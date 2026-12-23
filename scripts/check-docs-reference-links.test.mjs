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
