import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'

import { TEMPLATE_CATALOG, explorerItemsEn, explorerItemsZh } from '../.vitepress/data/catalog.ts'

const source = readFileSync(new URL('../.vitepress/theme/components/ArchExplorer.vue', import.meta.url), 'utf8')
const script = source.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)?.[1] || ''
assert.ok(script, 'ArchExplorer script missing')

const executableScript = stripTypeScriptTypes(script.replace(/^import .*$/gm, ''), { mode: 'strip' })
const createExplorer = new Function(
  'ref',
  'computed',
  'useData',
  'withBase',
  'explorerItemsEn',
  'explorerItemsZh',
  `${executableScript}\nreturn { lang, tabs, items, filter, filtered, resultCountLabel, generalLabel }`,
)

const ref = value => ({ value })
const computed = getter => ({ get value() { return getter() } })

const categories = ['common', 'ai', 'agent', 'prompt', 'industrial']
function fixture(size, prefix) {
  return Array.from({ length: size }, (_, index) => ({
    name: `${prefix} ${index + 1}`,
    icon: '🧱',
    cat: categories[index % categories.length],
    desc: `${prefix} description ${index + 1}`,
    link: `/${prefix.toLowerCase()}/templates/item-${index + 1}/README`,
  }))
}

function mount({ zh, en, lang = 'zh' }) {
  const langRef = ref(lang)
  const withBase = path => path
  return createExplorer(
    ref,
    computed,
    () => ({ lang: langRef }),
    withBase,
    en,
    zh,
  )
}

function labels(tabs) {
  return Object.fromEntries(tabs.value.map(tab => [tab.k, tab.t]))
}

test('derives both All-tab totals from 31-entry localized fixtures', () => {
  const zh = fixture(31, 'ZH')
  const en = fixture(31, 'EN')
  const explorer = mount({ zh, en })

  assert.deepEqual(labels(explorer.tabs), {
    all: '全部 31',
    common: '🗺️ 经典 / 通用',
    ai: '🤖 AI 原生',
    agent: '🦾 编码 / 自治 Agent',
    prompt: '📜 系统提示词',
    industrial: '🏭 工业 / 嵌入式',
  })
  assert.equal(explorer.resultCountLabel.value, '共 31 项结果')
  assert.equal(explorer.filtered.value.length, 31)

  explorer.lang.value = 'en'
  assert.deepEqual(labels(explorer.tabs), {
    all: 'All 31',
    common: '🗺️ Classic / General',
    ai: '🤖 AI-native',
    agent: '🦾 Coding / Autonomous Agents',
    prompt: '📜 System Prompts',
    industrial: '🏭 Industrial / Embedded',
  })
  assert.equal(explorer.resultCountLabel.value, '31 results')
})

test('tracks a 32-entry catalog and keeps category filtering separate from the All total', () => {
  const zh = fixture(32, 'ZH')
  const en = fixture(32, 'EN')
  const explorer = mount({ zh, en })

  assert.equal(labels(explorer.tabs).all, '全部 32')
  assert.equal(explorer.items.value, zh)
  assert.equal(explorer.resultCountLabel.value, '共 32 项结果')

  explorer.filter.value = 'ai'
  const zhAi = zh.filter(item => item.cat === 'ai')
  assert.equal(zhAi.length, 7)
  assert.deepEqual(explorer.filtered.value, zhAi)
  assert.equal(explorer.resultCountLabel.value, '共 7 项结果')
  assert.equal(labels(explorer.tabs).all, '全部 32', 'category selection must not change the All total')

  explorer.lang.value = 'en'
  assert.equal(labels(explorer.tabs).all, 'All 32')
  assert.equal(explorer.generalLabel.value, 'General')
  assert.deepEqual(explorer.filtered.value, en.filter(item => item.cat === 'ai'))
  assert.equal(explorer.resultCountLabel.value, '7 results')
})

test('keeps the Explorer arrays wired to the current bilingual catalog registration', () => {
  assert.equal(explorerItemsZh.length, TEMPLATE_CATALOG.length)
  assert.equal(explorerItemsEn.length, TEMPLATE_CATALOG.length)
  assert.deepEqual(
    explorerItemsZh.map(item => item.link),
    TEMPLATE_CATALOG.map(item => `/templates/${item.slug}/README`),
  )
  assert.deepEqual(
    explorerItemsEn.map(item => item.link),
    TEMPLATE_CATALOG.map(item => `/en/templates/${item.slug}/README`),
  )
})

test('real catalog renders both All labels from the exported collections', () => {
  const zhExplorer = mount({ zh: explorerItemsZh, en: explorerItemsEn })
  assert.equal(labels(zhExplorer.tabs).all, `全部 ${explorerItemsZh.length}`)
  assert.equal(zhExplorer.resultCountLabel.value, `共 ${explorerItemsZh.length} 项结果`)

  zhExplorer.lang.value = 'en'
  assert.equal(labels(zhExplorer.tabs).all, `All ${explorerItemsEn.length}`)
  assert.equal(zhExplorer.resultCountLabel.value, `${explorerItemsEn.length} results`)
})