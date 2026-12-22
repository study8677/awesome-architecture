import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const checker = fileURLToPath(new URL('./check-diagrams.mjs', import.meta.url))
// The English chapter 01 has bindings for fence indices 0 and 1.
const bound = 'en/tutorial/01-fixture.md'
const unbound = 'en/tutorial/fixture.md'
const manifest = '.vitepress/flows/sources.json'

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'check-diagrams-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const folder of ['tutorial', 'templates', 'cases', 'en/tutorial', 'en/templates', 'en/cases', '.vitepress/flows']) {
    mkdirSync(join(cwd, folder), { recursive: true })
  }
  writeFileSync(join(cwd, bound), '# Bound article\n\n```text\nA > B\n```\n\n```text\nB > C\n```\n')
  writeFileSync(join(cwd, unbound), '# Unbound article\n')
  const run = (...args) => spawnSync(process.execPath, [checker, ...args], { cwd, encoding: 'utf8' })
  const result = run('--refresh')
  assert.equal(result.status, 0, result.stderr)
  return { cwd, run }
}

test('accepts correctly bound articles and unbound articles with no fences', t => {
  const { cwd, run } = fixture(t)
  const sources = JSON.parse(readFileSync(join(cwd, manifest), 'utf8'))
  assert.deepEqual(Object.keys(sources), [bound])
  assert.equal(sources[bound].length, 2)
  const result = run()
  assert.equal(result.status, 0, result.stderr)
})

for (const args of [[], ['--refresh']]) {
  test(`rejects orphan bindings after removing every fence (${args[0] || 'check'})`, t => {
    const { cwd, run } = fixture(t)
    const before = readFileSync(join(cwd, manifest), 'utf8')
    writeFileSync(join(cwd, bound), '# Bound article without fences\n')
    const result = run(...args)
    assert.equal(readFileSync(join(cwd, manifest), 'utf8'), before)
    assert.equal(result.status, 1, result.stderr)
    assert.ok(result.stderr.includes(`${bound} orphan 0`), result.stderr)
  })
}
