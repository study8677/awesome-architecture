import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const scenarios = fs.readFileSync(new URL('../.preview-v2/scenarios.js', import.meta.url), 'utf8')
const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')

function element(extra = {}) {
  return {
    innerHTML: '',
    textContent: '',
    value: '',
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    getAttribute: () => null,
    removeAttribute() {},
    append() {},
    focus() {},
    closest: () => null,
    showModal() {},
    close() {},
    ...extra,
  }
}

function setup(hash = '#case/0/1/db') {
  const elements = {}
  const $ = selector => elements[selector] || (elements[selector] = element())
  const onClick = []
  const url = new URL('https://example.test/awesome-architecture/' + hash)
  const location = { protocol: url.protocol, href: url.href, hash }
  const history = { replaceState: (_state, _title, next) => { location.hash = next } }
  const attrs = new Map()
  const nodes = ['user', 'web', 'single', 'db', 'pay', 'queue', 'lock', 'order'].map(key => element({
    dataset: { node: key },
    setAttribute(name, value) { attrs.set(key + ':' + name, String(value)) },
    getAttribute(name) { return attrs.get(key + ':' + name) ?? null },
  }))
  const nodeByKey = new Map(nodes.map(node => [node.dataset.node, node]))
  const focusCalls = new Map()
  const stageButtons = new Map([0, 1].map(index => {
    const button = element({
      dataset: { stage: String(index) },
      focus() { focusCalls.set(index, (focusCalls.get(index) || 0) + 1) },
    })
    return [String(index), button]
  }))
  const nativeQuerySelector = selector => {
    const nodeKey = selector.match(/^\[data-node="([^"]+)"\]$/)?.[1]
    if (nodeKey) return nodeByKey.get(nodeKey) || null
    return elements[selector] || (elements[selector] = element())
  }
  const document = {
    documentElement: { dataset: {} },
    title: '',
    querySelector: nativeQuerySelector,
    querySelectorAll: selector => selector === '[data-node]' || selector === '.node' ? nodes : [],
    addEventListener: (type, handler) => { if (type === 'click') onClick.push(handler) },
  }
  const groups = [Array.from({ length: 30 }, (_, i) => ({ link: '/tutorial/' + i, text: 'T' + i }))]
  const cases = [{ id: 'stararena-ticketing', text: '01 · StarArena:演唱会抢票系统', link: '/cases/stararena-ticketing/README' }]
  const context = vm.createContext({
    catalog: { groups, templates: [], cases, topics: [], supplements: [], references: [] },
    icons: new Proxy({}, { get: (_, key) => String(key) }),
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    document,
    window: { addEventListener() {}, scrollTo() {} },
    history,
    location,
    ResizeObserver: class { constructor(callback) { this.callback = callback } observe() {} disconnect() {} },
    URL,
    resetReader() {},
    openReader: () => false,
    readerLink: () => '',
    mountComments() {},
    setCanonicalMetadata() {},
    syncCommentsTheme() {},
    commentsMarkup: () => '',
    englishHref: () => '/en/',
    GISCUS_RETURN_KEY: 'giscus-return',
  })
  vm.runInContext(scenarios, context)
  vm.runInContext(app, context)

  function selectNode(key) {
    click({ tagName: 'BUTTON', dataset: { node: key }, closest: () => ({ dataset: { node: key } }) })
  }

  function selectStage(index) {
    const target = stageButtons.get(String(index))
    elements['[data-stage="' + index + '"]'] = target
    click({ tagName: 'BUTTON', dataset: { stage: String(index) }, closest: () => target })
  }

  function click(target) {
    for (const handler of onClick) handler({ target, button: 0 })
  }

  return {
    location,
    inspector: () => $('#inspector'),
    pressed: () => nodes.filter(node => node.getAttribute('aria-pressed') === 'true').map(node => node.dataset.node),
    selectStage,
    selectNode,
    focusCalls,
  }
}

test('switching stages preserves a selected component shared by both stages', () => {
  const page = setup()
  assert.equal(page.location.hash, '#case/0/1/db')
  assert.match(page.inspector().innerHTML, /票务数据库/)

  page.selectStage(0)

  assert.equal(page.location.hash, '#case/0/0/db')
  assert.match(page.inspector().innerHTML, /票务数据库/)
  assert.ok(page.pressed().includes('db'))
  assert.ok(page.focusCalls.get(0) > 0, 'stage button keeps keyboard focus')
})

test('reselecting the current stage keeps the selected component instead of restoring the authored default', () => {
  const page = setup()
  page.selectStage(1)

  assert.equal(page.location.hash, '#case/0/1/db')
  assert.match(page.inspector().innerHTML, /票务数据库/)
  assert.ok(page.pressed().includes('db'))
})

test('switching stages falls back to the authored default when the selected component is unavailable', () => {
  const page = setup('#case/0/1/queue')
  page.selectStage(0)

  assert.equal(page.location.hash, '#case/0/0/single')
  assert.match(page.inspector().innerHTML, /票务单体/)
  assert.ok(page.pressed().includes('single'))

  page.selectStage(1)
  assert.equal(page.location.hash, '#case/0/1/queue')
  assert.match(page.inspector().innerHTML, /虚拟等候室/)
})
