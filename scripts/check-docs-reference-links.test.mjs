import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const checker = fileURLToPath(new URL('./check-docs.mjs', import.meta.url))
const doc = 'en/tutorial/README.md'

function check(t, body) {
  const cwd = mkdtempSync(join(tmpdir(), 'check-docs-refs-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const folder of ['tutorial', 'templates', 'cases', 'en/tutorial', 'en/templates', 'en/cases']) {
    mkdirSync(join(cwd, folder), { recursive: true })
  }
  writeFileSync(join(cwd, 'tutorial/README.md'), '# 教程\n')
  writeFileSync(join(cwd, doc), `# Tutorial\n\n${body}\n`)
  return spawnSync(process.execPath, [checker], { cwd, encoding: 'utf8' })
}

test('still rejects inline links to Chinese pages', t => {
  const result = check(t, '[Templates](/templates/README.md)')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /\[Cross-Locale Link\] en\/tutorial\/README\.md points to non-EN root path: \/templates\/README\.md/)
})

for (const [name, usage] of [
  ['full', '[Templates][templates]'],
  ['collapsed', '[Templates][]'],
  ['shortcut', '[Templates]'],
]) {
  test(`rejects ${name} reference links to an absolute Chinese path`, t => {
    const result = check(t, `See ${usage}.\n\n[Templates]: /templates/README.md`)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /\[Cross-Locale Link\] en\/tutorial\/README\.md points to non-EN root path: \/templates\/README\.md/)
  })
}

test('rejects reference links to a relative path outside en/', t => {
  const result = check(t, 'See [the guide][Guide  Page].\n\n[guide page]: ../../templates/README.md#start')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /points outside en\/: \.\.\/\.\.\/templates\/README\.md#start \(templates\/README\.md\)/)
})

test('accepts reference links that stay in the English site', t => {
  const result = check(
    t,
    'See [Templates][abs] and [Cases][rel].\n\n[abs]: /en/templates/README.md\n[rel]: <../cases/README.md> "English cases"',
  )
  assert.equal(result.status, 0, result.stderr)
})

test('ignores unused definitions', t => {
  const result = check(t, 'No links here.\n\n[unused]: /templates/README.md')
  assert.equal(result.status, 0, result.stderr)
})

test('ignores reference syntax inside fenced and inline code examples', t => {
  const result = check(
    t,
    'Write `[Templates][zh]` like this:\n\n```md\n[Templates][zh]\n\n[zh]: /templates/README.md\n```\n\n~~~\n[x]: /cases/README.md\n~~~\n\nThen [x] stays plain text.',
  )
  assert.equal(result.status, 0, result.stderr)
})

test('rejects a shortcut reference followed by a colon in the middle of a paragraph', t => {
  const result = check(t, 'See [Templates]: for details.\n\n[templates]: /templates/README.md')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /points to non-EN root path: \/templates\/README\.md/)
})

for (const [name, body] of [
  ['collapsed reference', 'See [Architecture\ntemplates][].\n\n[architecture templates]: /templates/README.md'],
  ['full reference', 'See [the templates][Architecture\ntemplates].\n\n[architecture templates]: /templates/README.md'],
  ['definition', 'See [architecture templates].\n\n[Architecture\ntemplates]: /templates/README.md'],
]) {
  test(`rejects a ${name} label split across lines`, t => {
    const result = check(t, body)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /points to non-EN root path: \/templates\/README\.md/)
  })
}

test('does not join a label across a blank line', t => {
  const result = check(t, 'See [Architecture\n\ntemplates].\n\n[architecture templates]: /templates/README.md')
  assert.equal(result.status, 0, result.stderr)
})

test('ignores inline links inside fenced and inline code examples', t => {
  const result = check(
    t,
    'Write `[Templates](/templates/README.md)` like this:\n\n```md\n[Templates](/templates/README.md)\n```',
  )
  assert.equal(result.status, 0, result.stderr)
})

test('ignores reference syntax inside a fenced example in a blockquote', t => {
  const result = check(t, '> ```md\n> [Example][ref]\n> ```\n\n[ref]: /templates/README.md')
  assert.equal(result.status, 0, result.stderr)
})

test('rejects a reference resolved by a definition inside a blockquote', t => {
  const result = check(t, 'See [Example][ref].\n\n> [ref]: /templates/README.md')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /points to non-EN root path: \/templates\/README\.md/)
})

test('ends a fence left open inside a blockquote when the blockquote ends', t => {
  const result = check(t, '> ```md\n> [Example][ref]\n\nSee [Example][ref].\n\n[ref]: /templates/README.md')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /points to non-EN root path: \/templates\/README\.md/)
})

test('does not close a top-level fence with a quoted fence line', t => {
  const result = check(t, '```md\n> ```\n[Example][ref]\n```\n\n[ref]: /templates/README.md')
  assert.equal(result.status, 0, result.stderr)
})
