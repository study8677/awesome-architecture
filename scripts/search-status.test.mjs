import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const appSrc = readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')

test('search dialog announces result counts politely outside the results list', () => {
  assert.match(appSrc, /<p class="result-status" role="status" aria-live="polite" aria-atomic="true"><\/p><div class="results"><\/div>/)

  const resultsFn = appSrc.match(/function results\(\)\{[\s\S]*?\n\}/)
  assert.ok(resultsFn, 'results() not found in app.js')

  const nodes = {
    '#query': { value: '' },
    '.result-status': { textContent: '' },
    '.results': { innerHTML: '' },
  }
  const templates = [
    { slug: 'cache', name: 'Cache Alpha', link: '/templates/cache/README' },
    { slug: 'queue', name: 'Queue Alpha Beta', link: '/templates/queue/README' },
  ]
  const run = new Function(
    '$',
    'templates',
    'cases',
    'lessons',
    'catalog',
    'featured',
    'match',
    'sceneUrl',
    'doc',
    'icon',
    `${resultsFn[0]}; results();`
  )
  const exec = (query) => {
    nodes['#query'].value = query
    run(
      (sel) => nodes[sel],
      templates,
      [{ name: 'Case One', link: '/cases/one' }],
      [{ text: 'Lesson One', link: '/tutorial/one' }],
      { topics: [], supplements: [] },
      [0, 1],
      (item, q) => !q || (item.name || item.text || '').toLowerCase().includes(q.toLowerCase()),
      () => '#case',
      (l) => `#${l}`,
      () => ''
    )
  }

  // 2 matches
  exec('Alpha')
  assert.equal(nodes['.result-status'].textContent, '找到 2 条结果')
  assert.ok(nodes['.results'].innerHTML.includes('Cache Alpha'))

  // 1 match
  exec('Beta')
  assert.equal(nodes['.result-status'].textContent, '找到 1 条结果')
  assert.ok(!nodes['.result-status'].textContent.includes('Queue Alpha Beta'))

  // 0 matches
  exec('NoSuchItem')
  assert.equal(nodes['.result-status'].textContent, '无匹配内容，请换一个关键词。')

  // Cleared query
  exec('')
  assert.equal(nodes['.result-status'].textContent, '')
})
