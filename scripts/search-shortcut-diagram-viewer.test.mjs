import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')

function setup() {
  const listeners = {}
  const events = []
  const dialog = {
    open: false,
    classList: { add() {}, remove() {} },
    setAttribute() {},
    showModal() { events.push('search opened'); this.open = true },
    close() { this.open = false },
    innerHTML: ''
  }
  const query = { value: '', focus: () => events.push('query focused') }
  const results = { innerHTML: '' }
  const nav = { classList: { contains: () => false, remove() {}, toggle() {} } }
  const elements = { dialog, '#query': query, '.results': results, nav }
  const viewer = { open: true, close() { this.open = false } }
  let current = null
  const context = vm.createContext({
    URL,
    location: new URL('https://example.test/#read/templates/demo'),
    icons: {},
    catalog: {
      groups: [[{ link: '/tutorial/01', text: '第一章' }]],
      templates: Array.from({ length: 31 }, (_, i) => ({ name: `模板 ${i}`, desc: '描述', slug: `template-${i}`, cat: 'all', link: `/templates/template-${i}/README` })),
      cases: [{ link: '/cases/demo' }],
      topics: [],
      supplements: []
    },
    scenes: [{ stages: [null, { keys: ['queue'] }] }],
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    ResizeObserver: class { disconnect() {} },
    openReader: () => true,
    readerLink: () => '',
    resetReader() {},
    setCanonicalMetadata() {},
    document: {
      documentElement: { dataset: {} },
      addEventListener: (type, listener) => { listeners[type] = listener },
      querySelector: selector => selector === 'dialog.flowViewer[open]' ? (current?.open ? current : null) : elements[selector] ?? null
    },
    window: { addEventListener() {}, scrollTo() {} }
  })
  vm.runInContext(app, context)
  return {
    events,
    viewer,
    enlarge() { current = viewer },
    press(key, modifiers = {}) {
      let prevented = false
      listeners.keydown({ key, target: { id: '' }, preventDefault: () => { prevented = true }, ...modifiers })
      return prevented
    }
  }
}

for (const [name, modifiers] of [['Ctrl+K', { ctrlKey: true }], ['Cmd+K', { metaKey: true }]]) {
  test(`${name} is suppressed while a diagram is enlarged and works again after it closes`, () => {
    const ui = setup()
    ui.enlarge()

    ui.press('k', modifiers)
    ui.press('K', modifiers)
    assert.deepEqual(ui.events, [], 'no search dialog is opened over the enlarged diagram')

    ui.viewer.close()
    ui.press('k', modifiers)
    assert.deepEqual(ui.events, ['search opened', 'query focused'])

    ui.press('k', modifiers)
    assert.deepEqual(ui.events, ['search opened', 'query focused'], 'an already open search dialog still claims the shortcut once')
  })
}

test('Escape over an enlarged diagram is left to the viewer, so it can close natively', () => {
  const ui = setup()
  ui.enlarge()

  assert.equal(ui.press('Escape'), false, 'the app does not cancel the native dialog close')
  assert.deepEqual(ui.events, [])

  ui.viewer.close()
  ui.press('k', { metaKey: true })
  assert.deepEqual(ui.events, ['search opened', 'query focused'])
})
