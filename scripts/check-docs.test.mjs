import assert from 'node:assert/strict'
import test from 'node:test'
import { missingTemplateSections, stripFencedCode } from './check-docs-structure.mjs'

function buildTemplate({ reference = '## 14. 参考原型', preamble = '', omit = [] } = {}) {
  const parts = []
  if (preamble) parts.push(preamble.trim())
  for (let i = 1; i <= 13; i++) {
    if (omit.includes(i)) continue
    parts.push(`## ${i}. Section ${i}\n\nBody of section ${i}.`)
  }
  parts.push(`${reference}\n\n- https://example.com/reference`)
  return parts.join('\n\n') + '\n'
}

test('stripFencedCode removes backtick fenced blocks and keeps surrounding prose', () => {
  const markdown = ['# Title', '', '```md', '## 7. Example', '```', '', '## 7. Real'].join('\n')
  assert.equal(stripFencedCode(markdown), ['# Title', '', '', '## 7. Real'].join('\n'))
})

test('stripFencedCode removes tilde fenced blocks of any opening length', () => {
  const markdown = ['## 1. Intro', '~~~', '## 2. Fake', '~~~', '## 2. Real'].join('\n')
  assert.equal(stripFencedCode(markdown), ['## 1. Intro', '## 2. Real'].join('\n'))

  const long = ['~~~~md', '~~~', '## 3. Fake', '~~~', '~~~~', '## 3. Real'].join('\n')
  assert.equal(stripFencedCode(long), ['## 3. Real'].join('\n'))
})

test('stripFencedCode keeps a shorter inner fence from closing a longer outer fence', () => {
  const markdown = ['````md', '```md', '## 7. Example', '```', '````', '## 7. Real'].join('\n')
  assert.equal(stripFencedCode(markdown), ['## 7. Real'].join('\n'))
})

test('stripFencedCode treats an unclosed fence as lasting until the end of the document', () => {
  const markdown = ['## 1. Intro', '```', '## 2. Fake', '## 14. 参考原型'].join('\n')
  assert.equal(stripFencedCode(markdown), ['## 1. Intro'].join('\n'))
})

test('stripFencedCode ignores indented code, inline backticks, and backtick info strings', () => {
  const indented = '    ```\n## 1. Still visible'
  assert.equal(stripFencedCode(indented), indented)

  const inline = 'Use ``` to open a fence.\n## 1. Still visible'
  assert.equal(stripFencedCode(inline), inline)

  const badInfo = '```foo`bar\n## 1. Still visible'
  assert.equal(stripFencedCode(badInfo), badInfo)
})

test('accepts a template with real numbered headings and the 14th reference section', () => {
  assert.deepEqual(missingTemplateSections(buildTemplate()), [])
})

test('accepts existing reference-section variants in both languages', () => {
  const variants = [
    '## 14. 参考原型与延伸阅读',
    '## 14. References & Further Reading',
    '## Reference Sources',
    '## 14. Reference prototypes and further reading',
    '## 参考原型与延伸阅读',
  ]
  for (const reference of variants) {
    assert.deepEqual(missingTemplateSections(buildTemplate({ reference })), [], reference)
  }
})

test('reports a genuinely missing section when real headings are absent', () => {
  const missing7 = buildTemplate({ omit: [7] })
  assert.deepEqual(missingTemplateSections(missing7), [7])

  const missingRef = buildTemplate({ reference: '## 15. Something else' })
  assert.deepEqual(missingTemplateSections(missingRef), [14])
})

test('headings inside backtick fences do not satisfy missing sections', () => {
  const content = buildTemplate({ omit: [7], preamble: '```md\n## 7. Example\n```' })
  assert.deepEqual(missingTemplateSections(content), [7])

  const fakeReference = buildTemplate({
    preamble: '```md\n## 14. 参考原型\n```',
    reference: '',
  })
  assert.deepEqual(missingTemplateSections(fakeReference), [14])
})

test('headings inside tilde fences do not satisfy missing sections', () => {
  const content = buildTemplate({ omit: [7], preamble: '~~~md\n## 7. Example\n~~~' })
  assert.deepEqual(missingTemplateSections(content), [7])

  const fakeReference = buildTemplate({
    preamble: '~~~\n## Reference\n~~~',
    reference: '',
  })
  assert.deepEqual(missingTemplateSections(fakeReference), [14])
})

test('real headings after a closed fence still satisfy the structure check', () => {
  const content = buildTemplate({
    omit: [7],
    preamble: '```md\n## 7. Example\n```\n\n## 7. Real heading',
  })
  assert.deepEqual(missingTemplateSections(content), [])
})
