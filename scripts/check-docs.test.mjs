import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const CHECK_SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'check-docs.mjs')

function makeFixture(zhTemplate, enTemplate, extraDirs = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'awesome-arch-docs-'))
  for (const dir of ['tutorial', 'templates/sample', 'cases', 'en/tutorial', 'en/templates/sample', 'en/cases']) {
    fs.mkdirSync(path.join(root, dir), { recursive: true })
  }
  fs.writeFileSync(path.join(root, 'templates/sample/README.md'), zhTemplate, 'utf8')
  fs.writeFileSync(path.join(root, 'en/templates/sample/README.md'), enTemplate, 'utf8')
  for (const [rel, content] of Object.entries(extraDirs)) {
    const full = path.join(root, rel)
    fs.mkdirSync(path.dirname(full), { recursive: true })
    fs.writeFileSync(full, content, 'utf8')
  }
  return root
}

function runCheck(cwd) {
  try {
    const stdout = execFileSync(process.execPath, [CHECK_SCRIPT], { cwd, encoding: 'utf8', stdio: 'pipe' })
    return { status: 0, output: stdout }
  } catch (err) {
    return { status: err.status ?? 1, output: `${err.stdout || ''}${err.stderr || ''}` }
  }
}

function buildTemplate({ refHeading = '## 14. 参考原型', omit = [], fenced = {} } = {}) {
  const lines = []
  for (let i = 1; i <= 13; i++) {
    if (fenced[i]) {
      const { fence = '```', inner = '' } = fenced[i]
      lines.push(`${fence}markdown`, `## ${i}. Example inside fence`, inner, fence)
    } else if (!omit.includes(i)) {
      lines.push(`## ${i}. Section ${i}`)
    }
  }
  if (refHeading) lines.push(refHeading)
  return lines.join('\n') + '\n'
}

test('rejects missing headings disguised inside backtick and tilde fences', (t) => {
  const zh = buildTemplate({ fenced: { 7: { fence: '```' } } })
  const en = buildTemplate({ refHeading: '## 14. Reference Prototypes', fenced: { 7: { fence: '~~~' } } })
  const root = makeFixture(zh, en)
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const res = runCheck(root)
  assert.equal(res.status, 1)
  assert.match(res.output, /templates\/sample\/README\.md is missing section "## 7\."/)
  assert.match(res.output, /en\/templates\/sample\/README\.md is missing section "## 7\."/)
})

test('ignores nested fences inside a longer outer fence', (t) => {
  const zh = buildTemplate({ fenced: { 7: { fence: '````', inner: '```\n## 7. Nested\n```' } } })
  const en = buildTemplate({ refHeading: '## 14. Reference Prototypes' })
  const root = makeFixture(zh, en)
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const res = runCheck(root)
  assert.equal(res.status, 1)
  assert.match(res.output, /templates\/sample\/README\.md is missing section "## 7\."/)
})

test('accepts real headings and reference-section variants while keeping template exceptions', (t) => {
  const variants = [
    ['## 14. 参考原型', '## 14. Reference'],
    ['## 参考原型', '## Reference Prototypes'],
  ]
  for (const [zhRef, enRef] of variants) {
    const root = makeFixture(
      buildTemplate({ refHeading: zhRef }),
      buildTemplate({ refHeading: enRef }),
      {
        'templates/ai-native-organization/README.md': '# Non-standard exception\n',
        'en/templates/ai-native-organization/README.md': '# Non-standard exception\n',
      }
    )
    t.after(() => fs.rmSync(root, { recursive: true, force: true }))

    const res = runCheck(root)
    assert.equal(res.status, 0, res.output)
  }
})
