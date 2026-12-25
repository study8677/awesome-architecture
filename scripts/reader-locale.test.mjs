import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const stub = new Proxy(function () {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? [][key].bind([]) : stub),
  set: () => true,
  apply: () => stub,
})

const readerSource = fs.readFileSync(new URL('../.preview-v2/reader.js', import.meta.url), 'utf8')

function createContext() {
  const siteRoot = new URL('https://study8677.github.io/awesome-architecture/')
  const original = (path) => new URL('.' + path + (path.endsWith('/') ? '' : '.html'), siteRoot).href
  const lessons = [{ link: '/tutorial/01-architecture-mindset', text: '01 · 架构思维' }]
  const templates = [{ link: '/templates/payment-system/README', name: '支付系统', cat: 'common' }]
  const cases = [{ link: '/cases/patchdesk-saas/README', text: '01 · SaaS: PatchDesk' }]
  const supplements = [{ link: '/templates/no-mirror/README', name: 'No Mirror', cat: 'ai', en: false }]

  let headerHtml = ''
  const context = vm.createContext({
    $: (selector) => (selector === 'header' ? { set innerHTML(v) { headerHtml = v }, get innerHTML() { return headerHtml } } : stub),
    $$: () => [],
    icon: () => '',
    dialog: stub,
    window: stub,
    localStorage: stub,
    sessionStorage: stub,
    URL,
    AbortController,
    scrollY: 0,
    innerHeight: 0,
    console: { error: () => {} },
    contentDB: null,
    siteRoot,
    lessons,
    groups: [lessons],
    subjects: ['入门'],
    cases,
    scenes: [],
    glyphs: [],
    templates,
    categories: { all: 'all', common: 'common', ai: 'ai' },
    catalog: { topics: [], supplements },
    page: '',
    doc: (link) => link,
    original,
    sceneUrl: () => '',
    fetch: () => new Promise(() => {}),
    document: {
      title: '',
      body: { classList: stub },
      documentElement: stub,
      head: stub,
      addEventListener: () => {},
      querySelector: () => stub, querySelectorAll: () => [],
      createElement: () => stub,
      getElementById: () => null,
    },
    frame() {
      headerHtml = `<a class="tool locale" href="${context.englishHref()}">EN</a>`
    },
  })
  vm.runInContext(readerSource, context)
  return { context, getHeaderHtml: () => headerHtml }
}

test('EN link resolves to the English mirror for tutorial 01, payment-system, and PatchDesk with base path', () => {
  const { context, getHeaderHtml } = createContext()

  assert.equal(context.englishHref(), 'https://study8677.github.io/awesome-architecture/en/')

  assert.equal(context.openReader('tutorial', '01', ''), true)
  assert.match(getHeaderHtml(), /href="https:\/\/study8677\.github\.io\/awesome-architecture\/en\/tutorial\/01-architecture-mindset\.html"/)

  assert.equal(context.openReader('templates', 'payment-system', ''), true)
  assert.match(getHeaderHtml(), /href="https:\/\/study8677\.github\.io\/awesome-architecture\/en\/templates\/payment-system\/README\.html"/)

  assert.equal(context.openReader('cases', 'patchdesk-saas', ''), true)
  assert.match(getHeaderHtml(), /href="https:\/\/study8677\.github\.io\/awesome-architecture\/en\/cases\/patchdesk-saas\/README\.html"/)

  context.resetReader()
  assert.equal(context.englishHref(), 'https://study8677.github.io/awesome-architecture/en/')
})

test('EN link falls back to the English homepage when an article has no English mirror', () => {
  const { context, getHeaderHtml } = createContext()
  assert.equal(context.openReader('templates', 'no-mirror', ''), true)
  assert.match(getHeaderHtml(), /href="https:\/\/study8677\.github\.io\/awesome-architecture\/en\/"/)
})
