import assert from 'node:assert/strict'
import test from 'node:test'
import { languageAlternates, validateAlternateLinks } from '../.vitepress/i18n.mjs'

const pairs = (...paths) => {
  const set = new Set(paths)
  return (candidate) => set.has(candidate)
}

const hrefs = (links) => links.map((link) => [link.hreflang, link.href])

test('a paired article declares the same zh-Hans/en alternates from both sides', () => {
  const exists = pairs('tutorial/01-why.md', 'en/tutorial/01-why.md')

  const zh = languageAlternates('tutorial/01-why.md', exists)
  const en = languageAlternates('en/tutorial/01-why.md', exists)

  assert.deepEqual(hrefs(zh), [
    ['zh-Hans', 'tutorial/01-why'],
    ['en', 'en/tutorial/01-why'],
  ])
  assert.deepEqual(zh, en, 'both sides declare the identical pair, so the links are reciprocal')
})

test('unpaired sources declare no alternates', () => {
  assert.deepEqual(languageAlternates('tutorial/only-zh.md', () => false), [])
  assert.deepEqual(languageAlternates('en/only-en.md', (candidate) => candidate === 'en/only-en.md'), [])
})

test('index pages map to the directory URL that cleanUrls serves', () => {
  const exists = pairs('index.md', 'en/index.md', 'templates/x/index.md', 'en/templates/x/index.md')

  assert.deepEqual(hrefs(languageAlternates('index.md', exists)), [
    ['zh-Hans', ''],
    ['en', 'en/'],
  ])
  assert.deepEqual(hrefs(languageAlternates('en/templates/x/index.md', exists)), [
    ['zh-Hans', 'templates/x/'],
    ['en', 'en/templates/x/'],
  ])
})

test('validation accepts reciprocal pairs and ignores unpaired pages', () => {
  const pagePaths = ['index.md', 'en/index.md', 'tutorial/a.md', 'en/tutorial/a.md', 'tutorial/only-zh.md']
  const pageSet = new Set(pagePaths)
  const linksByPage = Object.fromEntries(
    pagePaths.map((page) => [page, languageAlternates(page, (candidate) => pageSet.has(candidate))]),
  )

  assert.deepEqual(validateAlternateLinks(linksByPage, pagePaths), [])
})

test('validation reports a link to a page that does not exist', () => {
  const linksByPage = {
    'tutorial/a.md': [
      { rel: 'alternate', hreflang: 'zh-Hans', href: 'tutorial/a' },
      { rel: 'alternate', hreflang: 'en', href: 'en/tutorial/a' },
    ],
  }

  const errors = validateAlternateLinks(linksByPage, ['tutorial/a.md'])

  assert.equal(errors.length, 1)
  assert.match(errors[0], /missing en page: en\/tutorial\/a/)
})

test('validation reports a pair that only one side declares', () => {
  const linksByPage = {
    'tutorial/a.md': [
      { rel: 'alternate', hreflang: 'zh-Hans', href: 'tutorial/a' },
      { rel: 'alternate', hreflang: 'en', href: 'en/tutorial/a' },
    ],
    'en/tutorial/a.md': [],
  }

  const errors = validateAlternateLinks(linksByPage, ['tutorial/a.md', 'en/tutorial/a.md'])

  assert.equal(errors.length, 1)
  assert.match(errors[0], /tutorial\/a\.md and en\/tutorial\/a\.md do not declare the same language pair/)
})
