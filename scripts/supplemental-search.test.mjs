import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import * as data from '../.vitepress/data/catalog.ts'

const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')
const scenarios = fs.readFileSync(new URL('../.preview-v2/scenarios.js', import.meta.url), 'utf8')
const templates = data.TEMPLATE_CATALOG.map(t => ({ ...t.zh, slug: t.slug, cat: t.cat, link: '/templates/' + t.slug + '/README' }))
const supplement = { slug: 'ai-native-organization', cat: 'ai', name: 'AI 原生组织专题', link: '/templates/ai-native-organization/README' }
const groups = ['zhTutorial', 'zhTutorialAdvanced', 'zhTutorialPractice', 'zhTutorialCollab', 'zhTutorialStack', 'zhTutorialOrg'].map(k => data[k].filter(i => /^\d\d/.test(i.text)))

function setup(supplements) {
  const catalog = { templates, groups, cases: data.zhCases.slice(1), topics: data.zhTutorialTraining, references: [], supplements }
  const element = () => ({ innerHTML: '', textContent: '', value: '', hidden: false, dataset: {}, classList: { remove() {} }, setAttribute() {}, focus() {}, showModal() {}, close() {} })
  const elements = {
    header: element(), footer: element(), main: element(), dialog: element(),
    '#filter': element(), '#matches': element(), '#supplements': element(),
    '#supplementMatches': element(), '#count': element(), '.tabs [aria-pressed=true]': element(),
  }
  const context = vm.createContext({
    catalog, icons: new Proxy({}, { get: (_, key) => String(key) }),
    document: { documentElement: { dataset: {} }, querySelector: s => elements[s] ?? null, querySelectorAll: () => [], addEventListener() {} },
    window: { addEventListener() {}, scrollTo() {} },
    location: { protocol: 'https:', href: 'https://example.test/awesome-architecture/', hash: '#home' },
    localStorage: { getItem: () => null }, URL,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    ResizeObserver: class { disconnect() {} },
    resetReader() {}, readerLink: path => path, setCanonicalMetadata() {},
  })
  vm.runInContext(scenarios, context)
  vm.runInContext(app, context)
  context.library()
  elements['.tabs [aria-pressed=true]'].dataset.cat = 'all'
  return {
    filter(query, cat = 'all') {
      elements['#filter'].value = query
      elements['.tabs [aria-pressed=true]'].dataset.cat = cat
      context.filterTemplates()
      return {
        matches: elements['#matches'].innerHTML,
        supplements: elements['#supplementMatches'].innerHTML,
        hidden: elements['#supplements'].hidden,
        count: elements['#count'].textContent,
      }
    },
  }
}

for (const query of ['AI 原生组织专题', 'ai-native-organization']) {
  test(`supplemental search "${query}" keeps zero formal results and shows the match separately`, () => {
    const view = setup([supplement])
    const state = view.filter(query)
    assert.equal(state.count, '跨分类搜索 · 0 个模板')
    assert.match(state.matches, /没有匹配的模板/)
    assert.equal(state.hidden, false)
    assert.match(state.supplements, /href="\/templates\/ai-native-organization\/README"/)
    assert.match(state.supplements, /AI 原生组织专题/)
  })
}

test('an empty supplemental catalog keeps the section hidden on those queries', () => {
  const view = setup([])
  for (const query of ['AI 原生组织专题', 'ai-native-organization']) {
    const state = view.filter(query)
    assert.equal(state.count, '跨分类搜索 · 0 个模板')
    assert.equal(state.hidden, true)
    assert.equal(state.supplements, '')
  }
})

test('formal catalog counts and ordinary searches are unchanged', () => {
  const view = setup([supplement])
  const all = view.filter('')
  assert.equal(all.count, `${templates.length} 个模板`)
  assert.equal((all.matches.match(/class="tile /g) || []).length, templates.length)
  assert.equal(all.hidden, false)
  const formal = view.filter('支付')
  assert.ok((formal.matches.match(/class="tile /g) || []).length > 0)
  assert.ok(formal.count.startsWith('跨分类搜索 · '))
  assert.ok(!formal.count.includes(templates.length))
  assert.equal(formal.hidden, true)
  assert.equal(formal.supplements, '')
})

test('category filtering still counts only formal templates and hides non-matching supplements', () => {
  const view = setup([supplement])
  const ai = view.filter('', 'ai')
  const expected = templates.filter(t => t.cat === 'ai')
  assert.equal(ai.count, `${expected.length} 个模板`)
  assert.equal((ai.matches.match(/class="tile /g) || []).length, expected.length)
  assert.equal(ai.hidden, false)
  const common = view.filter('', 'common')
  assert.equal(common.count, `${templates.filter(t => t.cat === 'common').length} 个模板`)
  assert.equal(common.hidden, true)
  assert.equal(common.supplements, '')
})
