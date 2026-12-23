import assert from 'node:assert/strict'
import test from 'node:test'
import {
  EN_LANG,
  SITE_URL,
  ZH_LANG,
  counterpartSource,
  languageAlternates,
  matchesExclude,
  pageUrl,
  validateLanguageAlternates,
} from '../.vitepress/i18n.mjs'

const pair = (page) => {
  const zhSource = page.replace(/^en\//, '')
  const enSource = 'en/' + zhSource
  return [
    { lang: ZH_LANG, href: pageUrl(zhSource) },
    { lang: EN_LANG, href: pageUrl(enSource) },
  ]
}

test('a paired article declares the same zh-Hans and en alternates on both sides', () => {
  const zhPage = 'templates/url-shortener/README.md'
  const enPage = 'en/templates/url-shortener/README.md'

  const zh = languageAlternates(zhPage, { exists: (file) => file === enPage })
  const en = languageAlternates(enPage, { exists: (file) => file === zhPage })

  assert.deepEqual(zh, [
    { lang: ZH_LANG, href: SITE_URL + 'templates/url-shortener/README' },
    { lang: EN_LANG, href: SITE_URL + 'en/templates/url-shortener/README' },
  ])
  assert.deepEqual(en, zh)
})

test('unpaired sources declare nothing, including sources whose counterpart is excluded', () => {
  // 英文对应文件不存在
  assert.deepEqual(languageAlternates('tutorial/01-architecture-mindset.md', { exists: () => false }), [])
  // 对应文件存在,但被 srcExclude 排除(根 README 不是页面)
  assert.deepEqual(languageAlternates('en/README.md', { exists: (file) => file === 'README.md' }), [])
  assert.equal(matchesExclude('README.md'), true)
  assert.equal(matchesExclude('templates/README.md'), false)
})

test('index pages pair the site root with the English home', () => {
  const zh = languageAlternates('index.md', { exists: (file) => file === 'en/index.md' })
  const en = languageAlternates('en/index.md', { exists: (file) => file === 'index.md' })

  assert.deepEqual(zh, [
    { lang: ZH_LANG, href: SITE_URL },
    { lang: EN_LANG, href: SITE_URL + 'en/' },
  ])
  assert.deepEqual(en, zh)
  assert.equal(pageUrl('tutorial/README.md'), SITE_URL + 'tutorial/README')
  assert.equal(counterpartSource('en/index.md'), 'index.md')
})

test('accepts a fully reciprocal link map', () => {
  const map = new Map([
    ['templates/url-shortener/README.md', pair('templates/url-shortener/README.md')],
    ['en/templates/url-shortener/README.md', pair('templates/url-shortener/README.md')],
    ['tutorial/01-architecture-mindset.md', []],
  ])
  assert.deepEqual(validateLanguageAlternates(map), [])
})

test('rejects an alternate that points at a page which does not exist', () => {
  const map = new Map([
    ['templates/url-shortener/README.md', pair('templates/url-shortener/README.md')],
  ])
  const errors = validateLanguageAlternates(map)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /en\/templates\/url-shortener\/README/)
  assert.match(errors[0], /no page has that URL/)
})

test('rejects a one-sided declaration', () => {
  const map = new Map([
    ['templates/url-shortener/README.md', pair('templates/url-shortener/README.md')],
    ['en/templates/url-shortener/README.md', []],
  ])
  const errors = validateLanguageAlternates(map)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /not reciprocal/)
})
