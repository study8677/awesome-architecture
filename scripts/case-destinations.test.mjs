import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const scenarios = fs.readFileSync(new URL('../.preview-v2/scenarios.js', import.meta.url), 'utf8')
const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')
const reader = fs.readFileSync(new URL('../.preview-v2/reader.js', import.meta.url), 'utf8')
const readerLinkSrc = reader.match(/^function readerLink\([\s\S]*?\n\}/m)?.[0]
assert.ok(readerLinkSrc, 'readerLink() missing')

const cases = [
  { id: 'syncroom-collaboration', text: '04 · SyncRoom:实时协同工作台', link: '/cases/syncroom-collaboration/README' },
  { id: 'new-reading', text: '00 · New:阅读案例', link: '/cases/new-reading/README' },
  { id: 'stararena-ticketing', text: '01 · StarArena:演唱会抢票系统', link: '/cases/stararena-ticketing/README' },
  { id: 'patchdesk-saas', text: '02 · PatchDesk:轻量工单 SaaS', link: '/cases/patchdesk-saas/README' },
  { id: 'documind-rag', text: '03 · DocuMind:企业 RAG 知识库', link: '/cases/documind-rag/README' },
  { id: 'feedstream-content', text: '05 · FeedStream:内容分发系统', link: '/cases/feedstream-content/README' },
  { id: 'codepilot-agent', text: '06 · CodePilot:编码 Agent 平台', link: '/cases/codepilot-agent/README' },
]

function element(extra = {}) {
  return {
    innerHTML: '',
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    getAttribute: () => null,
    removeAttribute() {},
    focus() {},
    closest: () => null,
    showModal() {},
    close() {},
    ...extra,
  }
}

function appSetup(rows = cases, hash = '#cases') {
  const elements = {}
  const $ = selector => elements[selector] || (elements[selector] = element())
  const groups = [Array.from({ length: 30 }, (_, i) => ({ link: '/tutorial/' + i, text: 'T' + i }))]
  const catalog = { groups, templates: [], cases: rows, topics: [], supplements: [], references: [] }
  const context = vm.createContext({
    catalog,
    icons: new Proxy({}, { get: (_, key) => String(key) }),
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    document: {
      documentElement: { dataset: {} },
      title: '',
      querySelector: $,
      querySelectorAll: () => [],
      addEventListener() {},
    },
    window: { addEventListener() {}, scrollTo() {} },
    history: { replaceState() {} },
    location: { protocol: 'https:', href: 'https://example.test/awesome-architecture/', hash },
    ResizeObserver: class { observe() {} disconnect() {} },
    URL,
    resetReader() {},
    openReader: () => false,
    mountComments() {},
    setCanonicalMetadata() {},
    syncCommentsTheme() {},
    commentsMarkup: () => '',
    englishHref: () => '/en/',
    GISCUS_RETURN_KEY: 'giscus-return',
  })
  vm.runInContext(readerLinkSrc, context)
  vm.runInContext(scenarios, context)
  vm.runInContext(app, context)
  return { context, $, elements }
}

test('case list and search follow stable case ids after reordering and insertion', () => {
  const { context, $, elements } = appSetup()
  const html = $('main').innerHTML
  const rows = [...html.matchAll(/<a class="caseRow" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .map(([, href, body]) => ({ href, body }))
  assert.equal(rows.length, 6)

  // SyncRoom is reading-only even when moved to the first position.
  assert.equal(rows[0].href, '#read/cases/syncroom-collaboration')
  assert.doesNotMatch(rows[0].body, /交互推演/)
  assert.match(rows[0].body, /阅读案例/)

  // Interactive cases keep their own scenarios; inserting a reading-only row shifts positions only.
  assert.equal(rows[1].href, '#read/cases/new-reading')
  assert.equal(rows[2].href, '#case/0/1/queue')
  assert.equal(rows[3].href, '#case/1/1/outbox')
  assert.equal(rows[4].href, '#case/2/1/mix')
  assert.match(rows[2].body, /交互推演/)
  assert.match(rows[3].body, /交互推演/)
  assert.match(rows[4].body, /交互推演/)

  // Search resolves the same stable mapping and leaves reading-only rows on article links.
  elements['#query'] = element({ value: 'SyncRoom' })
  context.results()
  assert.match($('.results').innerHTML, /href="#read\/cases\/syncroom-collaboration"/)
  assert.doesNotMatch($('.results').innerHTML, /href="#case\/0\//)

  elements['#query'].value = 'StarArena'
  context.results()
  assert.match($('.results').innerHTML, /href="#case\/0\/1\/"/)

  elements['#query'].value = 'DocuMind'
  context.results()
  assert.match($('.results').innerHTML, /href="#case\/2\/1\/"/)
})

test('existing interactive deep links still open their original case after catalog reordering', () => {
  const { $ } = appSetup(cases, '#case/0/1/queue')
  const html = $('main').innerHTML
  assert.match(html, /演唱会抢票系统/)
  assert.match(html, /href="#read\/cases\/stararena-ticketing"/)
})

function readerSetup(rows = cases) {
  const stub = new Proxy(function () {}, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? [][key].bind([]) : stub),
    set: () => true,
    apply: () => stub,
  })
  const main = element()
  const context = vm.createContext({
    $: selector => (selector === 'main' ? main : stub),
    $$: () => [],
    icon: () => '',
    dialog: stub,
    window: { addEventListener() {}, scrollTo() {} },
    localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    URL,
    AbortController,
    scrollY: 0,
    innerHeight: 0,
    contentDB: null,
    siteRoot: new URL('https://test.invalid/'),
    lessons: [],
    groups: [],
    subjects: [],
    cases: rows,
    glyphs: [],
    templates: [],
    categories: { all: 'all' },
    catalog: { topics: [], supplements: [] },
    page: '',
    doc: link => link,
    original: link => 'https://test.invalid' + link,
    sceneUrl: (id, s, n) => '#case/' + id + '/' + s + '/' + n,
    fetch: () => new Promise(() => {}),
    document: {
      title: '',
      body: { classList: stub },
      documentElement: stub,
      head: stub,
      addEventListener() {},
      querySelector: () => stub, querySelectorAll: () => [],
      createElement: () => stub,
      getElementById: () => null,
    },
    frame() {},
  })
  vm.runInContext(scenarios, context)
  vm.runInContext(reader, context)
  return { context, main }
}

test('reader lab links resolve by stable case id under reordered cases', () => {
  const { context, main } = readerSetup()
  assert.equal(context.openReader('cases', 'stararena-ticketing', ''), true)
  assert.match(main.innerHTML, /href="#case\/0\/1\/queue"/)
  assert.doesNotMatch(main.innerHTML, /href="#case\/2\//)

  context.resetReader()
  assert.equal(context.openReader('cases', 'syncroom-collaboration', ''), true)
  assert.doesNotMatch(main.innerHTML, /class="labLink"/)
})

test('final interactive case leads to reading the next catalog case instead of looping', () => {
  const ordered = [
    cases[2],
    cases[3],
    cases[4],
    cases[0],
    cases[5],
    cases[6],
  ]
  const nextLink = hash => {
    const { $ } = appSetup(ordered, hash)
    const nextSection = $('main').innerHTML.match(/<div class="sectionTitle next">([\s\S]*?)<\/div>/)?.[1]
    assert.ok(nextSection)
    const links = [...nextSection.matchAll(/<a class="inline" href="([^"]+)">([\s\S]*?)<\/a>/g)]
    const match = links.at(-1)
    assert.ok(match)
    return { href: match[1], label: match[2].replace(/<svg[\s\S]*?<\/svg>/g, '').trim() }
  }

  assert.deepEqual(nextLink('#case/0/1/queue'), { href: '#case/1/1/', label: '下一案例' })
  assert.deepEqual(nextLink('#case/1/1/outbox'), { href: '#case/2/1/', label: '下一案例' })
  assert.deepEqual(nextLink('#case/2/1/mix'), { href: '#read/cases/syncroom-collaboration', label: '阅读下一案例 · SyncRoom' })
})
