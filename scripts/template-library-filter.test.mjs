import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const app = fs.readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')
const templates = [
  { slug: 'payment-system', cat: 'common', name: '支付系统', desc: '幂等 · 对账', link: '/templates/payment-system/README' },
  { slug: 'rag-knowledge-base', cat: 'ai', name: 'RAG 知识库', desc: '检索 · 生成', link: '/templates/rag-knowledge-base/README' },
  { slug: 'chat-agent', cat: 'ai', name: '对话 Agent', desc: '规划 · 工具', link: '/templates/chat-agent/README' },
  { slug: 'prompt-gateway', cat: 'prompt', name: '提示词网关', desc: '缓存 · 路由', link: '/templates/prompt-gateway/README' }
]

function library() {
  const listeners = {}
  const filter = { value: '' }
  const matches = { innerHTML: '' }
  const count = { textContent: '' }
  const catButtons = Object.keys({ all: 1, common: 1, ai: 1, prompt: 1 }).map(cat => {
    const attrs = { 'aria-pressed': String(cat === 'all') }
    return {
      tagName: 'BUTTON', dataset: { cat }, attrs,
      setAttribute: (name, value) => { attrs[name] = String(value) },
      closest: selector => selector === 'button,a' ? catButtons.find(button => button.dataset.cat === cat) : null
    }
  })
  const dialog = { open: false, classList: { add() {}, remove() {} }, close() {}, setAttribute() {} }
  const generic = () => ({ innerHTML: '', textContent: '', value: '', dataset: {}, setAttribute() {}, close() {}, classList: { add() {}, remove() {} } })
  const elements = {
    '#filter': filter, '#matches': matches, '#count': count, dialog,
    header: generic(), footer: generic(), main: generic()
  }
  const document = {
    documentElement: { dataset: {} },
    title: '',
    addEventListener: (type, listener) => { listeners[type] = listener },
    querySelector: selector => selector === '.tabs [aria-pressed=true]'
      ? catButtons.find(button => button.attrs['aria-pressed'] === 'true')
      : elements[selector] ?? null,
    querySelectorAll: selector => selector === '[data-cat]' ? catButtons : []
  }
  const location = { hash: '#templates', href: 'https://example.test/#templates', protocol: 'https:', pathname: '/' }
  const context = vm.createContext({
    URL, location, icons: {}, templates, featured: [], groups: [], topics: [], supplements: [], references: [],
    catalog: { templates, cases: [], groups: [], topics: [], supplements: [], references: [] },
    scenes: [{ id: 'demo', name: '演示', template: 'demo', stages: [{ keys: [] }, { keys: [] }], focus: '' }],
    cases: [],
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    ResizeObserver: class { disconnect() {} observe() {} },
    openReader: () => false,
    readerLink: () => '',
    resetReader() {},
    setCanonicalMetadata() {},
    document,
    window: { addEventListener() {}, scrollTo() {} },
    history: { replaceState() {} },
    localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null },
    GISCUS_RETURN_KEY: 'giscus-return'
  })
  const appSource = app.replace('const {templates,cases,groups}=catalog', 'const {templates,cases,groups}=catalog;globalThis.__templates=templates')
  vm.runInContext(appSource, context)
  const clickCategory = cat => listeners.click({ target: catButtons.find(button => button.dataset.cat === cat) })
  const type = value => {
    filter.value = value
    listeners.input({ target: { id: 'filter' } })
  }
  return { filter, matches, count, catButtons, clickCategory, type, location }
}

test('selecting a category preserves the search query and intersects the results', () => {
  const page = library()
  page.type('rag')
  page.clickCategory('ai')

  assert.equal(page.filter.value, 'rag')
  assert.equal(page.matches.innerHTML.includes('RAG 知识库'), true)
  assert.equal(page.matches.innerHTML.includes('对话 Agent'), false)
  assert.equal(page.matches.innerHTML.includes('提示词网关'), false)
  assert.equal(page.catButtons.find(button => button.dataset.cat === 'ai').attrs['aria-pressed'], 'true')
  assert.equal(page.catButtons.filter(button => button.attrs['aria-pressed'] === 'true').length, 1)
})

test('searching after choosing a category only returns matches in that category', () => {
  const page = library()
  page.clickCategory('prompt')
  page.type('agent')

  assert.equal(page.matches.innerHTML.includes('没有匹配的模板'), true)
  assert.equal(page.count.textContent, '系统提示词 · 搜索 · 0 个模板')
})

test('All clears the category refinement without clearing the query', () => {
  const page = library()
  page.type('agent')
  page.clickCategory('ai')
  assert.equal(page.matches.innerHTML.includes('对话 Agent'), true)

  page.clickCategory('all')
  assert.equal(page.filter.value, 'agent')
  assert.equal(page.matches.innerHTML.includes('对话 Agent'), true)
  assert.equal(page.matches.innerHTML.includes('提示词网关'), false)
  assert.equal(page.count.textContent, '跨分类搜索 · 1 个模板')
})

test('category-only browsing keeps the category scope visible in the count', () => {
  const page = library()
  page.clickCategory('common')

  assert.equal(page.matches.innerHTML.includes('支付系统'), true)
  assert.equal(page.matches.innerHTML.includes('RAG 知识库'), false)
  assert.equal(page.count.textContent, '经典系统 · 1 个模板')
})
