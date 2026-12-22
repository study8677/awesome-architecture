import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')

test('a history transition closes the enlarged diagram before replacing the article', () => {
  const location = new URL('https://example.test/#read/templates/demo')
  const routes = []
  const events = []
  const main = {}
  const viewer = { close: () => events.push('viewer closed') }
  let openViewer = null
  let navigate
  const context = vm.createContext({
    URL,
    location,
    icons: {},
    catalog: { groups: [], cases: [], templates: [] },
    scenes: [{ stages: [null, { keys: ['queue'] }] }],
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    ResizeObserver: class { disconnect() {} },
    openReader: (...route) => { routes.push(route); return true },
    resetReader: () => events.push('reader reset'),
    setCanonicalMetadata() {},
    document: {
      documentElement: { dataset: {} },
      addEventListener() {},
      querySelector(selector) {
        if (selector === 'dialog') return { close() {} }
        if (selector === 'dialog.flowViewer[open]') return openViewer
        if (selector === 'main') return main
        return null
      }
    },
    window: {
      addEventListener(type, listener) { if (type === 'hashchange') navigate = listener },
      scrollTo() {}
    }
  })
  vm.runInContext(app, context)
  context.frame = () => {}
  context.home = () => '<h1>Home</h1>'

  events.length = 0
  openViewer = viewer
  location.hash = '#home'
  navigate()
  assert.deepEqual(events, ['viewer closed', 'reader reset'])
  assert.equal(main.innerHTML, '<h1>Home</h1>')

  events.length = 0
  openViewer = null
  location.hash = '#read/templates/demo'
  navigate()
  assert.deepEqual(events, ['reader reset'])
  assert.deepEqual(routes, [['templates', 'demo', undefined], ['templates', 'demo', undefined]])
})
