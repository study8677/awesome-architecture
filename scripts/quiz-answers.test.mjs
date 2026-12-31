import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { literalOptionCount, quizAnswerErrors } from './quiz-answers.mjs'

const checker = fileURLToPath(new URL('./check-docs.mjs', import.meta.url))

const quiz = (answer, options = "['A', 'B', 'C']") =>
  `<Quiz\n  question="Q?"\n  :options="${options}"\n  :answer="${answer}"\n  explanation="E -> F"\n/>`

test('literal option arrays are counted, including commas and escapes inside strings', () => {
  assert.equal(literalOptionCount("['a', 'b']"), 2)
  assert.equal(literalOptionCount(" [ 'a, b' , \"c\" , ] "), 2)
  assert.equal(literalOptionCount("['it\\'s', 'x']"), 2)
  assert.equal(literalOptionCount('[]'), 0)
})

test('non-literal option expressions are not evaluated', () => {
  assert.equal(literalOptionCount('options'), null)
  assert.equal(literalOptionCount("['a', b]"), null)
  assert.equal(literalOptionCount("['a'].concat(['b'])"), null)
  assert.equal(literalOptionCount("['a'"), null)
})

test('the first and last option indexes are valid', () => {
  assert.deepEqual(quizAnswerErrors(quiz(0)), [])
  assert.deepEqual(quizAnswerErrors(quiz(2)), [])
})

test('an index equal to the option count is reported with its line', () => {
  assert.deepEqual(quizAnswerErrors(`# Title\n\n${quiz(3)}`), [{ line: 3, answer: 3, count: 3 }])
})

test('negative indexes are reported', () => {
  assert.deepEqual(quizAnswerErrors(quiz(-1)), [{ line: 1, answer: -1, count: 3 }])
})

test('each quiz is checked on its own', () => {
  const md = [quiz(1), quiz(5, "['A', 'B']"), quiz(0)].join('\n\n')
  assert.deepEqual(quizAnswerErrors(md), [{ line: 8, answer: 5, count: 2 }])
})

test('bound expressions and quizzes without both literals are skipped', () => {
  assert.deepEqual(quizAnswerErrors(quiz('n + 1')), [])
  assert.deepEqual(quizAnswerErrors(quiz(9, 'opts')), [])
  assert.deepEqual(quizAnswerErrors('<Quiz :answer="9" />'), [])
  assert.deepEqual(quizAnswerErrors('Inline `<Quiz>` mention'), [])
})

test('a > inside an attribute value does not end the tag early', () => {
  const md = `<Quiz question="a > b?" :options="['x > y', 'z']" :answer="2" />`
  assert.deepEqual(quizAnswerErrors(md), [{ line: 1, answer: 2, count: 2 }])
})

function check(t, zh, en) {
  const cwd = mkdtempSync(join(tmpdir(), 'quiz-answers-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const dir of ['tutorial', 'templates', 'cases', 'en/tutorial', 'en/templates', 'en/cases']) {
    mkdirSync(join(cwd, dir), { recursive: true })
  }
  writeFileSync(join(cwd, 'tutorial/fixture.md'), zh)
  writeFileSync(join(cwd, 'en/tutorial/fixture.md'), en)
  const result = spawnSync(process.execPath, [checker], { cwd, encoding: 'utf8' })
  assert.ifError(result.error)
  return result
}

test('docs check reports the file and line of an out-of-range answer in each language', t => {
  const result = check(t, `# 标题\n\n${quiz(3)}`, quiz(-1))
  assert.equal(result.status, 1, result.stdout)
  assert.ok(result.stderr.includes('[Quiz Answer] tutorial/fixture.md:3 answer=3 is out of range for 3 option(s)'), result.stderr)
  assert.ok(result.stderr.includes('[Quiz Answer] en/tutorial/fixture.md:1 answer=-1 is out of range for 3 option(s)'), result.stderr)
})

test('docs check accepts different but valid answers per language', t => {
  const result = check(t, quiz(0), quiz(2))
  assert.equal(result.status, 0, result.stderr)
})

test('docs check ignores quizzes inside fenced examples', t => {
  const result = check(t, `${quiz(1)}\n\n\`\`\`vue\n${quiz(7)}\n\`\`\``, quiz(1))
  assert.equal(result.status, 0, result.stderr)
})
