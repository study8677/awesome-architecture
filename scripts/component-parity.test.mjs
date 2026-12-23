import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const checker = fileURLToPath(new URL('./check-docs.mjs', import.meta.url))

function check(t, zh, en) {
  const cwd = mkdtempSync(join(tmpdir(), 'component-parity-'))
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

for (const component of ['Quiz', 'DecisionCard']) {
  const real = `<${component} />`
  for (const fence of ['```', '~~~']) {
    const example = `${fence}vue\n${real}\n${fence}`
    test(`${component}: ${fence} example cannot hide a real mismatch`, t => {
      const result = check(t, real, example)
      assert.equal(result.status, 1, result.stdout)
      assert.ok(result.stderr.includes(`[Component Parity] <${component}> count mismatch in tutorial/fixture.md: zh=1, en=0`), result.stderr)
    })
    test(`${component}: ${fence} example cannot create a false mismatch`, t => {
      const result = check(t, `${real}\n\n${example}`, real)
      assert.equal(result.status, 0, result.stderr)
    })
  }
  test(`${component}: genuine count mismatches are still rejected`, t => {
    const result = check(t, real, `${real}\n${real}`)
    assert.equal(result.status, 1, result.stdout)
    assert.ok(result.stderr.includes(`[Component Parity] <${component}> count mismatch in tutorial/fixture.md: zh=1, en=2`), result.stderr)
  })
}

test('long fences ignore shorter and different delimiters, and resume at a valid close', t => {
  const zh = '  ````md\r\n```\r\n<Quiz />\r\n~~~~\r\n<DecisionCard />\r\n  ````` \r\n<Quiz />\r\n<DecisionCard />'
  const result = check(t, zh, '<Quiz />\n<DecisionCard />')
  assert.equal(result.status, 0, result.stderr)
})

test('an unclosed fence excludes examples through end of file', t => {
  const result = check(t, '<Quiz />\n~~~vue\n<DecisionCard />', '<Quiz />')
  assert.equal(result.status, 0, result.stderr)
})

test('inline backticks do not open a fence', t => {
  const result = check(t, '```code``` text\n<Quiz />', '<Quiz />')
  assert.equal(result.status, 0, result.stderr)
})

const outside = '<Quiz />\n<DecisionCard />'
const examples = '<Quiz />\n<DecisionCard />'
const fenceCases = {
  'three-space indented fence': `   \`\`\`vue\n${examples}\n   \`\`\``,
  'blockquote fence': '> ```vue\n> <Quiz />\n> <DecisionCard />\n> ```',
  'list inside a blockquote': '> - ~~~vue\n>   <Quiz />\n>   <DecisionCard />\n>   ~~~',
  'nested blockquote fence': '> > ~~~vue\n> > <Quiz />\n> > <DecisionCard />\n> > ~~~',
  'unclosed blockquote fence ending at the container boundary': '> ```vue\n> <Quiz />\n> <DecisionCard />',
  'list item opening fence': '- ```vue\n  <Quiz />\n  <DecisionCard />\n  ```',
  'list continuation fence': '- Example:\n\n  ~~~vue\n  <Quiz />\n  <DecisionCard />\n  ~~~',
  'ordered list continuation fence': '12. Example:\n\n    ```vue\n    <Quiz />\n    <DecisionCard />\n    ```',
  'unclosed list fence ending at the container boundary': '- ```vue\n  <Quiz />\n  <DecisionCard />',
  'four-space indented closer': '```vue\n    ```\n<Quiz />\n<DecisionCard />\n```',
  'closer with trailing text': '```vue\n``` trailing\n<Quiz />\n<DecisionCard />\n```',
  'shorter and different delimiters': '~~~~vue\n~~~\n```\n<Quiz />\n<DecisionCard />\n~~~~~',
}
for (const [name, example] of Object.entries(fenceCases)) {
  test(`${name}: ignore examples and count real components after the fence`, t => {
    const result = check(t, `${outside}\n\n${example}\n\n${outside}`, `${outside}\n${outside}`)
    assert.equal(result.status, 0, result.stderr)
  })
  test(`${name}: real components after the fence still cause a mismatch`, t => {
    const result = check(t, `${example}\n\n${outside}`, '')
    assert.equal(result.status, 1, result.stdout)
    for (const component of ['Quiz', 'DecisionCard']) {
      assert.ok(result.stderr.includes(`[Component Parity] <${component}> count mismatch in tutorial/fixture.md: zh=1, en=0`), result.stderr)
    }
  })
}

test('four-space indented fence-shaped code does not swallow later prose', t => {
  const result = check(t, '    ```vue\n\n<Quiz />\n<DecisionCard />', outside)
  assert.equal(result.status, 0, result.stderr)
})

test('backtick opener with a backtick in its info string does not swallow components', t => {
  const result = check(t, '```foo`bar\n\n<Quiz />\n<DecisionCard />', outside)
  assert.equal(result.status, 0, result.stderr)
})

test('unclosed list fence does not consume the next list item', t => {
  const result = check(t, '- ```vue\n  <Quiz />\n- <DecisionCard />', '<DecisionCard />')
  assert.equal(result.status, 0, result.stderr)
})

test('real components remain visible around an inline fence-shaped span', t => {
  const result = check(t, '<Quiz />\nUse ```code``` here.\n<DecisionCard />', outside)
  assert.equal(result.status, 0, result.stderr)
})

test('quote and list markers inside an ordinary fence remain literal', t => {
  const result = check(t, '~~~vue\n> ~~~\n> <Quiz />\n- ~~~\n  <DecisionCard />\n~~~\n' + outside, outside)
  assert.equal(result.status, 0, result.stderr)
})

test('multiline rendered components outside fences are counted', t => {
  const zh = '<Quiz\n  title="Real"\n/>\n\n~~~vue\n<DecisionCard />\n~~~\n\n<DecisionCard\n  verdict="Real"\n/>'
  const result = check(t, zh, outside)
  assert.equal(result.status, 0, result.stderr)
})


test('nested list fence excludes example and preserves real component', t => {
  const result = check(t, '- Outer\n  - ```vue\n    <Quiz />\n    ```\n\n<DecisionCard />', '<DecisionCard />')
  assert.equal(result.status, 0, result.stderr)
})

test('fence-shaped lines within a raw HTML block remain rendered', t => {
  const result = check(t, '<Quiz\n  title="Real"\n/>\n~~~vue\n<DecisionCard />\n~~~\n<DecisionCard\n  verdict="Real"\n/>', outside)
  assert.equal(result.status, 1, result.stdout)
  assert.ok(result.stderr.includes('[Component Parity] <DecisionCard> count mismatch in tutorial/fixture.md: zh=2, en=1'), result.stderr)
})
