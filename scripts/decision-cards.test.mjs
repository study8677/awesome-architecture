import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const previewSrc = readFileSync(new URL('../.preview-v2/preview.mjs', import.meta.url), 'utf8')
const readerSrc = readFileSync(new URL('../.preview-v2/reader.js', import.meta.url), 'utf8')

function extractVerdicts(source) {
  return [...source.matchAll(/<DecisionCard\b([\s\S]*?)\/>/g)].map(
    ([, props]) => props.match(/\bverdict="([^"]*)"/)?.[1] || ''
  )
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
