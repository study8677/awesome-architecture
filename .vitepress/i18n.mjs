// 中英页面配对规则:既被 .vitepress/config.mts 用来生成 hreflang alternates,
// 也被 scripts/check-docs.mjs 用来校验,生成与校验共享同一份规则,不会各说各话。
export const SITE_URL = 'https://study8677.github.io/awesome-architecture/'
export const ZH_LANG = 'zh-Hans'
export const EN_LANG = 'en'
export const EN_PREFIX = 'en/'

// 不算页面的源文件(与 VitePress 的 srcExclude 同义)。放在这里,
// 让「某个源文件是否会被发布」在生成与校验时只有一个答案。
export const SRC_EXCLUDE = ['README.md', 'README_en.md', 'CONTRIBUTING.md', 'templates/_TEMPLATE.md']

export function isEnglishSource(relativePath) {
  return relativePath.startsWith(EN_PREFIX)
}

// 源文件 → cleanUrls 后的站内路径,与 VitePress 的路由一致:
//   index.md → ''; en/index.md → 'en/'; templates/x/README.md → 'templates/x/README'
export function pagePath(relativePath) {
  return relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
}

export function pageUrl(relativePath) {
  return SITE_URL + pagePath(relativePath)
}

// 中文页在根目录,英文页在 en/ 下,两边互为镜像。
export function counterpartSource(relativePath) {
  return isEnglishSource(relativePath) ? relativePath.slice(EN_PREFIX.length) : EN_PREFIX + relativePath
}

function patternRegExp(pattern) {
  const body = pattern
    .split('**')
    .map((part) =>
      part
        .split('*')
        .map((chunk) => chunk.replace(/[.+^${}()|[\]\\?]/g, '\\$&'))
        .join('[^/]*'),
    )
    .join('.*')
  return new RegExp(`^${body}$`)
}

// 简单的 glob 匹配(只实现 * 与 **),覆盖 SRC_EXCLUDE 的写法。
export function matchesExclude(relativePath, patterns = SRC_EXCLUDE) {
  return patterns.some((pattern) => patternRegExp(pattern).test(relativePath))
}

// 只有「对应源文件存在且会被发布」时,一对翻译页才互相声明 alternates。
// 未翻译的页面返回 [],绝不生成指向 404 的 hreflang。
export function languageAlternates(relativePath, { exists = () => false, patterns = SRC_EXCLUDE } = {}) {
  const counterpart = counterpartSource(relativePath)
  if (!exists(counterpart) || matchesExclude(counterpart, patterns)) return []
  const zhSource = isEnglishSource(relativePath) ? counterpart : relativePath
  const enSource = isEnglishSource(relativePath) ? relativePath : counterpart
  return [
    { lang: ZH_LANG, href: pageUrl(zhSource) },
    { lang: EN_LANG, href: pageUrl(enSource) },
  ]
}

// 校验整张链接表:每个 href 必须落在真实页面上,且目标页声明同一对语言。
// 返回错误文案数组;空数组表示全部互惠。
export function validateLanguageAlternates(alternatesByPage) {
  const errors = []
  const reported = new Set()
  const pageByHref = new Map()

  const report = (key, message) => {
    if (reported.has(key)) return
    reported.add(key)
    errors.push(message)
  }

  for (const page of alternatesByPage.keys()) {
    const url = pageUrl(page)
    const existing = pageByHref.get(url)
    if (existing) {
      report(`url:${url}`, `[Language Alternates] ${page} and ${existing} both map to ${url}`)
    } else {
      pageByHref.set(url, page)
    }
  }

  for (const [page, alternates] of alternatesByPage) {
    if (
      alternates.length > 0 &&
      (alternates.length !== 2 || alternates[0].lang !== ZH_LANG || alternates[1].lang !== EN_LANG)
    ) {
      const langs = alternates.map((a) => a.lang).join(', ') || 'nothing'
      report(`shape:${page}`, `[Language Alternates] ${page} declares ${langs}; expected exactly ${ZH_LANG} then ${EN_LANG}`)
    }

    for (const { lang, href } of alternates) {
      const target = pageByHref.get(href)
      if (!target) {
        report(`missing:${page}->${href}`, `[Language Alternates] ${page} declares hreflang="${lang}" -> ${href}, but no page has that URL`)
        continue
      }
      const targetAlternates = alternatesByPage.get(target) ?? []
      if (JSON.stringify(targetAlternates) !== JSON.stringify(alternates)) {
        report(
          `pair:${[page, target].sort().join(' <-> ')}`,
          `[Language Alternates] ${page} and ${target} do not declare the same alternates (the ${lang} pair is not reciprocal)`,
        )
      }
    }
  }
  return errors
}
