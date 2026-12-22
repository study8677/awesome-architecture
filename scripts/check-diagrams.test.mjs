import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const checker = fileURLToPath(new URL('./check-diagrams.mjs', import.meta.url))

test('refresh rejects orphan bindings before writing the manifest', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'check-diagrams-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const dir of ['en/tutorial', 'en/templates', 'en/cases', 'tutorial', 'templates', 'cases', '.vitepress/flows']) {
    mkdirSync(join(cwd, dir), { recursive: true })
  }
  const check = (...args) => spawnSync(process.execPath, [checker, ...args], { cwd, encoding: 'utf8' })
  const manifest = join(cwd, '.vitepress/flows/sources.json')
  // Use Chapter 1's real bindings (slots 1 and 2) with entirely synthetic sources.
  const bound = 'tutorial/01-fixture.md'
  writeFileSync(join(cwd, bound), ['one', 'two', 'three'].map(text => '```text\n' + text + '\n```\n').join('\n'))
  writeFileSync(join(cwd, 'tutorial/plain.md'), 'No diagrams here.\n')

  const valid = check('--refresh')
  assert.equal(valid.status, 0, valid.stderr)
  const before = readFileSync(manifest, 'utf8')
  const sources = JSON.parse(before)
  assert.deepEqual(Object.keys(sources), [bound])
  assert.equal(sources[bound].length, 3)

  writeFileSync(join(cwd, bound), 'All fences removed.\n')
  for (const args of [['--refresh'], []]) {
    const invalid = check(...args)
    assert.equal(invalid.status, 1, invalid.stderr)
    assert.match(invalid.stderr, /tutorial\/01-fixture\.md orphan 1/)
    assert.equal(readFileSync(manifest, 'utf8'), before)
  }
})
