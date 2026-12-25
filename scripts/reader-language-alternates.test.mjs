import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const reader = readFileSync(new URL('../.preview-v2/reader.js', import.meta.url), 'utf8')
const site = 'https://study8677.github.io/awesome-architecture/'

function page() {
  const nodes = []
  const element = tag => ({tag, remove() { nodes.splice(nodes.indexOf(this), 1) }})
  const document = {
    createElement: element,
    head: {appendChild: node => nodes.push(node)},
    querySelector(selector) {
      if (selector === 'link[rel="canonical"]') return nodes.find(node => node.rel === 'canonical')
      if (selector === 'meta[name="giscus:backlink"]') return nodes.find(node => node.name === 'giscus:backlink')
    },
    querySelectorAll: () => nodes.filter(node => node.rel === 'alternate' && node.hreflang),
  }
  const catalog = {alternates: {
    '': [{hreflang: 'zh-Hans', href: ''}, {hreflang: 'en', href: 'en/'}],
    '/cases/stararena-ticketing/README': [
      {hreflang: 'zh-Hans', href: 'cases/stararena-ticketing/README'},
      {hreflang: 'en', href: 'en/cases/stararena-ticketing/README'},
    ],
  }}
  const context = vm.createContext({document, catalog, URL})
  vm.runInContext(reader, context)
  const alternates = () => document.querySelectorAll('link[rel="alternate"][hreflang]')
    .map(node => [node.hreflang, node.href])
  return {context, document, alternates}
}

test('reader navigation updates reciprocal alternates, clears unpaired pages and restores home', () => {
  const {context, document, alternates} = page()
  context.setCanonicalMetadata('')
  assert.deepEqual(alternates(), [['zh-Hans', site], ['en', site + 'en/']])

  context.setCanonicalMetadata('/cases/stararena-ticketing/README')
  const article = site + 'cases/stararena-ticketing/README'
  assert.equal(document.querySelector('link[rel="canonical"]').href, article)
  assert.equal(document.querySelector('meta[name="giscus:backlink"]').content, article)
  assert.deepEqual(alternates(), [
    ['zh-Hans', article], ['en', site + 'en/cases/stararena-ticketing/README'],
  ])

  context.setCanonicalMetadata('/templates/no-mirror/README')
  assert.deepEqual(alternates(), [])
  context.setCanonicalMetadata('')
  assert.deepEqual(alternates(), [['zh-Hans', site], ['en', site + 'en/']])
  assert.equal(document.querySelector('link[rel="canonical"]').href, site)
})
