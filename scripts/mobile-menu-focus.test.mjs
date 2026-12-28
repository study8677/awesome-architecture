import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')

function mobileMenu({ desktop = false } = {}) {
  const listeners = {}
  const state = { focus: null, shown: false }
  const attrs = { 'aria-expanded': 'false' }
  const location = new URL('https://example.test/#read/templates/demo')
  const link = {
    tagName: 'A',
    dataset: {},
    href: new URL('#home', location.href).href,
    closest: selector => selector === 'button,a' ? link : selector === 'nav' ? nav : null,
    focus: () => { if (desktop || state.shown) state.focus = link }
  }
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
      remove: () => {
        if (!desktop && state.shown && state.focus === link) state.focus = 'BODY'
        state.shown = false
      },
      contains: () => state.shown
    }
  }
  const elements = { nav, 'nav a': link, '.mobile': toggle, dialog: { open: false, close() {} } }
  const context = vm.createContext({
    URL,
    location,
    icons: {},
    catalog: { groups: [], cases: [], templates: [] },
    scenes: [{ stages: [null, { keys: ['queue'] }] }],
    matchMedia: query => ({ matches: query === '(max-width:780px)' && !desktop, addEventListener() {} }),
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
  location.hash = '#home'
  toggle.focus()
  return {
    state, attrs, link, toggle, location,
    clickLink: init => listeners.click({ target: link, ...init }),
    // A focused button turns Enter and Space into a click unless keydown is cancelled.
    press(key) {
      let cancelled = false
      listeners.keydown({ key, target: state.focus, preventDefault: () => { cancelled = true } })
      if (!cancelled && state.focus === toggle && (key === 'Enter' || key === ' ')) listeners.click({ target: toggle })
      else if (!cancelled && state.focus === link && key === 'Enter') {
        listeners.click({ target: link })
        location.href = link.href
      }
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


test('Enter on the currently open route closes the mobile menu and returns focus to the toggle', () => {
  const menu = mobileMenu()
  menu.press('Enter')
  assert.equal(menu.state.focus, menu.link)

  menu.press('Enter')
  assert.equal(menu.location.hash, '#home')
  assert.equal(menu.state.shown, false)
  assert.equal(menu.attrs['aria-expanded'], 'false')
  assert.equal(menu.state.focus, menu.toggle)
})

test('opening a link elsewhere keeps the mobile menu and its keyboard focus in the original tab', () => {
  for (const hash of ['#home', '#learn']) {
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
      const menu = mobileMenu()
      menu.link.href = new URL(hash, menu.location.href).href
      menu.press('Enter')
      menu.clickLink(init)

      assert.equal(menu.state.shown, true)
      assert.equal(menu.attrs['aria-expanded'], 'true')
      assert.equal(menu.state.focus, menu.link)
      menu.press('Escape')
      assert.equal(menu.state.focus, menu.toggle)
    }
  }
})

test('a different route closes the mobile menu without restoring focus to the current toggle', () => {
  const menu = mobileMenu()
  menu.link.href = new URL('#learn', menu.location.href).href
  menu.press('Enter')

  menu.press('Enter')
  assert.equal(menu.location.hash, '#learn')
  assert.equal(menu.state.shown, false)
  assert.equal(menu.attrs['aria-expanded'], 'false')
  assert.notEqual(menu.state.focus, menu.toggle)
})

test('activating the current route in desktop navigation does not focus the hidden mobile toggle', () => {
  const menu = mobileMenu({ desktop: true })
  menu.state.shown = true // The viewport may have widened while the menu was open.
  menu.link.focus()

  menu.press('Enter')
  assert.equal(menu.location.hash, '#home')
  assert.equal(menu.state.focus, menu.link)
})
