import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import test from 'node:test'
import { resolveConfig } from 'vitepress'

// MiniSearch is a dependency of VitePress, so resolve the copy VitePress uses.
const miniSearchPath = createRequire(import.meta.resolve('vitepress')).resolve('minisearch')
const { default: MiniSearch } = await import(pathToFileURL(miniSearchPath).href)
const { site } = await resolveConfig(fileURLToPath(new URL('..', import.meta.url)), 'build', 'production')
const configured = site.themeConfig.search.options?.miniSearch?.options

const docs = [
  { id: 'cache', title: '缓存', text: '热点数据失效的瞬间会发生缓存击穿,请求全部落到数据库。' },
  { id: 'payment', title: '支付系统', text: '重试时必须保证幂等,否则会重复扣款;写库前要先加锁。' },
  { id: 'redis', title: 'Session store', text: '会话放在Redis里,横向扩展时不用粘滞会话。Use a rate limiter.' },
]

// Same fields and search options as VitePress's local search.
function search(query, options = configured) {
  const index = new MiniSearch({
    fields: ['title', 'text'],
    searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 4, text: 2 } },
    ...options,
  })
  index.addAll(docs)
  return index.search(query).map((hit) => hit.id)
}

test('full-text search finds a Chinese term in the middle of a sentence', () => {
  assert.deepEqual(search('幂等'), ['payment'])
  assert.deepEqual(search('击穿'), ['cache'])
  assert.deepEqual(search('横向扩展'), ['redis'])
})

test('full-text search finds a single character at the end of a clause', () => {
  assert.deepEqual(search('锁'), ['payment'])
})

test('full-text search finds a Latin word written next to Chinese text', () => {
  assert.deepEqual(search('redis'), ['redis'])
  assert.deepEqual(search('rate limiter'), ['redis'])
})

test('Chinese terms that do not occur still return nothing', () => {
  assert.deepEqual(search('微服务'), [])
})

test('the tokenizer works after VitePress serializes it for the browser', () => {
  const tokenize = new Function(`return ${configured?.tokenize}`)()
  assert.deepEqual(search('幂等', { tokenize }), ['payment'])
})
