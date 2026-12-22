import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')

function mobileMenu() {
  const listeners = {}
  const state = { focus: null, shown: false }
  const attrs = { 'aria-expanded': 'false' }
  const link = { focus: () => { if (state.shown) state.focus = link } }
  const toggle = {
    tagName: 'BUTTON',
    dataset: { do: 'menu' },
    closest: selector => selector === 'button,a' ? toggle : null,
    setAttribute: (name, value) => { attrs[name] = String(value) },
    focus: () => { state.focus = toggle }
  }
  const nav = {
    classList: {
      toggle: () => (state.shown = !state.shown),
      remove: () => { state.shown = false },
      contains: () => state.shown
    }
  }
  const elements = { nav, 'nav a': link, '.mobile': toggle, dialog: { open: false, close() {} } }
  const context = vm.createContext({
    URL,
    location: new URL('https://example.test/#read/templates/demo'),
    icons: {},
    catalog: { groups: [], cases: [], templates: [] },
    scenes: [{ stages: [null, { keys: ['queue'] }] }],
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    ResizeObserver: class { disconnect() {} },
    openReader: () => true,
    resetReader() {},
    setCanonicalMetadata() {},
    document: {
      documentElement: { dataset: {} },
      addEventListener: (type, listener) => { listeners[type] = listener },
      querySelector: selector => elements[selector] ?? null
    },
    window: { addEventListener() {}, scrollTo() {} }
  })
  vm.runInContext(app, context)
  toggle.focus()
  return {
    state, attrs, link, toggle,
    // A focused button turns Enter and Space into a click unless keydown is cancelled.
    press(key) {
      let cancelled = false
      listeners.keydown({ key, target: state.focus, preventDefault: () => { cancelled = true } })
      if (!cancelled && state.focus === toggle && (key === 'Enter' || key === ' ')) listeners.click({ target: toggle })
    }
  }
}

for (const [name, key] of [['Enter', 'Enter'], ['Space', ' ']]) {
  test(`${name} opens the mobile menu on its first link and Escape returns to the button`, () => {
    const menu = mobileMenu()

    menu.press(key)
    assert.equal(menu.state.shown, true)
    assert.equal(menu.attrs['aria-expanded'], 'true')
    assert.equal(menu.state.focus, menu.link)

    menu.press('Escape')
    assert.equal(menu.state.shown, false)
    assert.equal(menu.attrs['aria-expanded'], 'false')
    assert.equal(menu.state.focus, menu.toggle)
  })

  test(`${name} on the button of an open menu closes it and keeps focus on the button`, () => {
    const menu = mobileMenu()
    menu.press(key)
    menu.toggle.focus()

    menu.press(key)
    assert.equal(menu.state.shown, false)
    assert.equal(menu.attrs['aria-expanded'], 'false')
    assert.equal(menu.state.focus, menu.toggle)
  })
}
