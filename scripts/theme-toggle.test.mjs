import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const appSrc = readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')

function loadThemeHarness(initialStoredTheme = null) {
  const store = new Map()
  if (initialStoredTheme !== null) store.set('aa-theme', initialStoredTheme)

  const documentElement = { dataset: {} }
  let headerHtml = ''
  let footerHtml = ''
  let syncCount = 0

  const headerEl = {
    get innerHTML() { return headerHtml },
    set innerHTML(v) { headerHtml = v },
  }
  const footerEl = {
    get innerHTML() { return footerHtml },
    set innerHTML(v) { footerHtml = v },
  }

  const themeLine = appSrc.match(/const theme=\(\)=>[^\n]+/)?.[0]
  const labelLine = appSrc.match(/const themeLabel=\(\)=>[^\n]+/)?.[0]
  const initLine = appSrc.match(/try\{document\.documentElement\.dataset\.theme=localStorage\.getItem\('aa-theme'\)\|\|'light'\}catch\{\}/)?.[0]
  const frameFn = appSrc.match(/function frame\(\)\{[\s\S]*?\n\}/)?.[0]
  const handlerBlock = appSrc.match(/if\(d\.do==='theme'\)\{[\s\S]*?\n \}/)?.[0]

  assert.ok(themeLine && labelLine && initLine && frameFn && handlerBlock, 'theme toggle code missing from app.js')

  const fn = new Function(
    'document', 'localStorage', '$', 'brand', 'page', 'icon', 'englishHref', 'original', 'github', 'syncCommentsTheme',
    `${themeLine}\n${labelLine}\n${initLine}\n${frameFn}\nreturn {
      frame,
      theme,
      themeLabel,
      toggle(el) { const d = { do: 'theme' }; ${handlerBlock} },
    }`
  )

  const harness = fn(
    { documentElement },
    {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => { store.set(k, String(v)) },
    },
    sel => sel === 'header' ? headerEl : footerEl,
    '<a class="brand">Brand</a>',
    'home',
    (name) => `<svg data-icon="${name}"></svg>`,
    () => '/en/',
    p => p,
    'https://github.com/study8677/awesome-architecture',
    () => { syncCount += 1 },
  )

  function parseThemeButton(html) {
    const match = html.match(/<button class="tool" data-do="theme"[^>]*>([\s\S]*?)<\/button>/)
    assert.ok(match, 'theme button missing from header')
    const tag = match[0]
    const label = tag.match(/aria-label="([^"]*)"/)?.[1]
    const pressed = tag.match(/aria-pressed="([^"]*)"/)?.[1]
    const iconName = match[1].match(/data-icon="([^"]*)"/)?.[1]
    const attrs = new Map([['aria-label', label], ['aria-pressed', pressed]])
    return {
      innerHTML: match[1],
      getAttribute(k) { return attrs.get(k) },
      setAttribute(k, v) { attrs.set(k, String(v)) },
      get iconName() { return this.innerHTML.match(/data-icon="([^"]*)"/)?.[1] || iconName },
    }
  }

  return {
    harness,
    documentElement,
    store,
    get syncCount() { return syncCount },
    rebuildHeader() {
      harness.frame()
      return parseThemeButton(headerHtml)
    },
  }
}

test('initial light theme exposes dark destination label and aria-pressed="false"', () => {
  const { documentElement, rebuildHeader } = loadThemeHarness()
  assert.equal(documentElement.dataset.theme, 'light')
  const btn = rebuildHeader()
  assert.equal(btn.getAttribute('aria-label'), '切换到深色模式')
  assert.equal(btn.getAttribute('aria-pressed'), 'false')
  assert.equal(btn.iconName, 'moon')
})

test('persisted dark theme exposes light destination label and aria-pressed="true"', () => {
  const { documentElement, rebuildHeader } = loadThemeHarness('dark')
  assert.equal(documentElement.dataset.theme, 'dark')
  const btn = rebuildHeader()
  assert.equal(btn.getAttribute('aria-label'), '切换到浅色模式')
  assert.equal(btn.getAttribute('aria-pressed'), 'true')
  assert.equal(btn.iconName, 'sun')
})

test('toggling twice and rebuilding header keeps accessible state, icon, storage, and comments sync in sync', () => {
  const ctx = loadThemeHarness('light')
  const btn = ctx.rebuildHeader()

  ctx.harness.toggle(btn)
  assert.equal(ctx.documentElement.dataset.theme, 'dark')
  assert.equal(ctx.store.get('aa-theme'), 'dark')
  assert.equal(btn.getAttribute('aria-label'), '切换到浅色模式')
  assert.equal(btn.getAttribute('aria-pressed'), 'true')
  assert.equal(btn.iconName, 'sun')
  assert.equal(ctx.syncCount, 1)

  const rebuiltDark = ctx.rebuildHeader()
  assert.equal(rebuiltDark.getAttribute('aria-label'), '切换到浅色模式')
  assert.equal(rebuiltDark.getAttribute('aria-pressed'), 'true')
  assert.equal(rebuiltDark.iconName, 'sun')

  ctx.harness.toggle(rebuiltDark)
  assert.equal(ctx.documentElement.dataset.theme, 'light')
  assert.equal(ctx.store.get('aa-theme'), 'light')
  assert.equal(rebuiltDark.getAttribute('aria-label'), '切换到深色模式')
  assert.equal(rebuiltDark.getAttribute('aria-pressed'), 'false')
  assert.equal(rebuiltDark.iconName, 'moon')
  assert.equal(ctx.syncCount, 2)
})
