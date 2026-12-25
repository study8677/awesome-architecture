import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import * as data from '../.vitepress/data/catalog.ts'

const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')
const scenarios = fs.readFileSync(new URL('../.preview-v2/scenarios.js', import.meta.url), 'utf8')
const groups = ['zhTutorial', 'zhTutorialAdvanced', 'zhTutorialPractice', 'zhTutorialCollab', 'zhTutorialStack', 'zhTutorialOrg'].map(key => data[key].filter(item => /^\d\d/.test(item.text)))
const catalog = {
  groups,
  templates: data.TEMPLATE_CATALOG.map(t => ({ ...t.zh, slug: t.slug, cat: t.cat, link: '/templates/' + t.slug + '/README' })),
  cases: data.zhCases.slice(1),
  topics: [...data.zhTutorialTraining],
  references: data.zhTutorial.filter(item => item.text.startsWith('附录 · ')),
  supplements: [{ slug: 'ai-native-organization', cat: 'ai', name: 'AI 原生组织专题', link: '/templates/ai-native-organization/README' }],
}

function setup() {
  const element = () => ({
    innerHTML: '',
    value: '',
    attrs: new Map(),
    classList: { remove() {} },
    setAttribute(name, value) { this.attrs.set(name, value) },
    focus() {},
    showModal() {},
    close() {},
  })
  const elements = {
    header: element(),
    footer: element(),
    main: element(),
    dialog: element(),
    '#query': element(),
    '.results': element(),
  }
  const context = vm.createContext({
    catalog,
    icons: new Proxy({}, { get: (_, key) => String(key) }),
    document: {
      documentElement: { dataset: {} },
      querySelector: selector => elements[selector] ?? null,
      querySelectorAll: () => [],
      addEventListener() {},
    },
    window: { addEventListener() {}, scrollTo() {} },
    location: { protocol: 'https:', href: 'https://study8677.github.io/awesome-architecture/', hash: '#home' },
    localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    URL,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    ResizeObserver: class { disconnect() {} },
    resetReader() {},
    readerLink: path => path,
    setCanonicalMetadata() {},
    syncCommentsTheme() {},
    commentsMarkup: () => '',
    englishHref: () => '/en/',
  })
  vm.runInContext(scenarios, context)
  vm.runInContext(app, context)
  context.frame()
  return {
    header: elements.header.innerHTML,
    dialog: elements.dialog,
    open(query) {
      elements['#query'].value = query
      context.search()
      return elements['.results'].innerHTML
    },
  }
}

test('homepage search button and dialog labels say they search the catalog', () => {
  const view = setup()
  const button = view.header.match(/<button class="search"[^>]*>([\s\S]*?)<\/button>/)?.[0]
  assert.ok(button, 'header search button missing')
  assert.match(button, /aria-label="搜索目录"/)
  assert.match(button, /<span>搜索目录<\/span>/)
  assert.doesNotMatch(view.header, />搜索内容</)

  view.open('')
  assert.equal(view.dialog.attrs.get('aria-label'), '目录搜索')
  assert.match(view.dialog.innerHTML, /placeholder="搜索目录：模板、教程、案例"/)
  assert.match(view.dialog.innerHTML, /aria-label="搜索目录：模板、教程、案例"/)
})

test('search dialog offers a full-text handoff resolved under the site base path', () => {
  const view = setup()
  view.open('')
  const handoff = view.dialog.innerHTML.match(/<div class="searchHandoff">[\s\S]*?<\/div>/)?.[0]
  assert.ok(handoff, 'search handoff missing from dialog')
  assert.match(handoff, /目录搜索只匹配标题与简介。/)
  const link = handoff.match(/<a href="([^"]+)">到文档页全文搜索/)
  assert.ok(link, 'full-text search link missing from handoff')
  assert.equal(link[1], 'https://study8677.github.io/awesome-architecture/tutorial/README.html')
  assert.notEqual(new URL(link[1]).pathname, '/')
})

test('empty state points at full-text search while catalog hits still appear', () => {
  const view = setup()
  const empty = '<p>目录中没有匹配项。正文关键词请用文档页的全文搜索。</p>'
  assert.equal(view.open('Lamport'), empty)
  assert.equal(view.open('zzzz-not-in-catalog'), empty)

  const payment = view.open('支付')
  assert.ok(payment.includes('/templates/payment-system/README'), '支付 should still match payment-system')
  assert.match(payment, /<a href=/)

  const topic = view.open('T01')
  assert.ok(topic.includes(data.zhTutorialTraining[0].text), 'T01 should still match the training topic')
})
