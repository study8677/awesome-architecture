import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createMarkdownRenderer } from 'vitepress'

const previewSrc = readFileSync(new URL('../.preview-v2/preview.mjs', import.meta.url), 'utf8')
const readerSrc = readFileSync(new URL('../.preview-v2/reader.js', import.meta.url), 'utf8')

const md = await createMarkdownRenderer('.')

// Run the extraction lines from preview.mjs itself; importing the file would start a build.
function extractVerdicts(markdown) {
  const pick = re => {
    const match = previewSrc.match(re)
    assert.ok(match, `${re} not found in preview.mjs`)
    return match[0]
  }
  const code = [
    pick(/function stripFences\([\s\S]*?\n\}/),
    pick(/const source=.*/),
    pick(/const verdicts=.*/),
    'return verdicts',
  ].join('\n')
  return new Function('md', 'readFileSync', 'resolve', 'root', 'link', code)(md, () => markdown, () => '', '', '')
}

function makeButton() {
  const attrs = new Map()
  let afterNode = null
  return {
    textContent: '',
    onclick: null,
    setAttribute(k, v) { attrs.set(k, String(v)) },
    getAttribute(k) { return attrs.get(k) },
    after(node) { afterNode = node },
    get verdictNode() { return afterNode },
  }
}

function wireButtons(buttons, data) {
  const match = readerSrc.match(/body\.querySelectorAll\('\.dc-btn'\)\.forEach\([\s\S]*?\n \}\)/)
  assert.ok(match, 'DecisionCard handler block not found in reader.js')
  const fn = new Function('body', 'data', 'document', match[0])
  fn(
    { querySelectorAll: () => buttons },
    data,
    { createElement: () => ({ hidden: false, textContent: '' }) }
  )
}

test('preview.mjs contains multi-card verdict extraction in source order', () => {
  assert.ok(previewSrc.includes('const verdicts=[...source.matchAll(/<DecisionCard\\b([\\s\\S]*?)\\/>/g)]'))
  assert.ok(previewSrc.includes('articles[link]={body,tests,verdict,verdicts}'))
})

test('extracts zero, one, and two distinct verdicts in source order', () => {
  assert.deepEqual(extractVerdicts('# Plain article\n'), [])
  assert.deepEqual(
    extractVerdicts('<DecisionCard title="One" verdict="Only" />'),
    ['Only']
  )
  assert.deepEqual(
    extractVerdicts(
      '<DecisionCard title="A" verdict="First" />\n<DecisionCard title="B" verdict="Second" />'
    ),
    ['First', 'Second']
  )
})

test('ignores fenced examples and keeps the order of real cards', () => {
  const card = verdict => `<DecisionCard title="T" verdict="${verdict}" />`
  const fenced = (mark, verdict) => `${mark}vue\n${card(verdict)}\n${mark}`

  for (const mark of ['```', '~~~', '````']) {
    assert.deepEqual(extractVerdicts(fenced(mark, 'Example only')), [])
    assert.deepEqual(
      extractVerdicts([
        fenced(mark, 'Example 1'), card('First'),
        fenced(mark, 'Example 2'), card('Second'),
        fenced(mark, 'Example 3'),
      ].join('\n\n')),
      ['First', 'Second']
    )
  }
})

test('follows Markdown fence rules around real cards', () => {
  const example = '<DecisionCard title="T" verdict="Example" />'
  const real = '<DecisionCard\n  title="T"\n  verdict="Real"\n/>'
  const cases = {
    'CRLF line endings': `\`\`\`vue\r\n${example}\r\n\`\`\`\r\n${real}`,
    'shorter fence inside a longer one': `\`\`\`\`md\n\`\`\`\n${example}\n\`\`\`\n${example}\n\`\`\`\`\n${real}`,
    'other fence character inside': `~~~md\n\`\`\`\n${example}\n~~~\n${real}`,
    'fence in a list item': `- \`\`\`vue\n  ${example}\n  \`\`\`\n\n${real}`,
    'fence in a quote': `> \`\`\`vue\n> ${example}\n> \`\`\`\n\n${real}`,
    'fence that ends with its quote': `> ~~~vue\n> ${example}\n\n${real}`,
    'fence that ends with its quote, no blank line': `> \`\`\`vue\n> ${example}\n${real}`,
    'fence that ends with a nested quote': `> > ~~~vue\n> > ${example}\n> ${real.replaceAll('\n', '\n> ')}`,
    'fence that ends with its list item': `- ~~~vue\n  ${example}\n\n  ${example}\n\n${real}`,
    'new fence right after a quote': `> ~~~vue\n> ${example}\n~~~vue\n${example}\n~~~\n${real}`,
    'inline code that starts with three backticks': `\`\`\`code\`\`\` text\n\n${real}`,
  }
  for (const [name, markdown] of Object.entries(cases)) {
    assert.deepEqual(extractVerdicts(markdown), ['Real'], name)
  }
})

test('reader wires distinct verdicts with independent toggles and aria-expanded', () => {
  const btns = [makeButton(), makeButton()]
  const verdicts = ['First', 'Second']
  wireButtons(btns, { verdict: verdicts[0], verdicts })

  assert.equal(btns[0].verdictNode.textContent, 'First')
  assert.equal(btns[1].verdictNode.textContent, 'Second')
  assert.equal(btns[0].verdictNode.hidden, true)
  assert.equal(btns[1].verdictNode.hidden, true)
  assert.equal(btns[0].getAttribute('aria-expanded'), 'false')
  assert.equal(btns[1].getAttribute('aria-expanded'), 'false')

  btns[0].onclick()
  assert.equal(btns[0].verdictNode.hidden, false)
  assert.equal(btns[0].getAttribute('aria-expanded'), 'true')
  assert.equal(btns[1].verdictNode.hidden, true)
  assert.equal(btns[1].getAttribute('aria-expanded'), 'false')

  btns[1].onclick()
  assert.equal(btns[1].verdictNode.hidden, false)
  assert.equal(btns[1].getAttribute('aria-expanded'), 'true')

  btns[0].onclick()
  assert.equal(btns[0].verdictNode.hidden, true)
  assert.equal(btns[0].getAttribute('aria-expanded'), 'false')
  assert.equal(btns[1].verdictNode.hidden, false)
})

test('reader handles zero-card and single-card articles cleanly', () => {
  const none = []
  wireButtons(none, { verdict: undefined, verdicts: [] })
  assert.equal(none.length, 0)

  const single = [makeButton()]
  wireButtons(single, { verdict: 'Only', verdicts: ['Only'] })
  assert.equal(single[0].verdictNode.textContent, 'Only')
  assert.equal(single[0].getAttribute('aria-expanded'), 'false')
  single[0].onclick()
  assert.equal(single[0].getAttribute('aria-expanded'), 'true')
})
