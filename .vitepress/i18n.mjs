// 双语站点的语言配对规则:中文页面在根路径,英文页面在 en/ 下。
// 元数据钩子与文档检查共用这里的实现,保证「生成链接」和「校验链接」用的是同一套规则。

const EN_PREFIX = 'en/'

// tutorial/x.md <-> en/tutorial/x.md
export function localePair(relativePath) {
  const zhPath = relativePath.startsWith(EN_PREFIX) ? relativePath.slice(EN_PREFIX.length) : relativePath
  return { zhPath, enPath: EN_PREFIX + zhPath }
}

// 与 VitePress 的 cleanUrls 一致:index.md 映射到所在目录,其他文件去掉 .md。
export function cleanPagePath(relativePath) {
  return relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
}

// 返回一个页面的 zh-Hans / en 互链;对侧页面不存在时返回空数组。
// 因此配对的两侧会声明完全相同的一对 href(天然互惠),未翻译的页面什么都不声明。
export function languageAlternates(relativePath, exists) {
  const { zhPath, enPath } = localePair(relativePath)
  const counterpart = relativePath.startsWith(EN_PREFIX) ? zhPath : enPath
  if (!exists(counterpart)) return []
  return [
    { rel: 'alternate', hreflang: 'zh-Hans', href: cleanPagePath(zhPath) },
    { rel: 'alternate', hreflang: 'en', href: cleanPagePath(enPath) },
  ]
}

// 校验已生成的一组互链(源文件路径 -> 链接数组)是否互惠:
// 每个 href 必须对应真实页面,且目标页面必须声明同一对链接。
export function validateAlternateLinks(linksByPage, pagePaths) {
  const byCleanPath = new Map(pagePaths.map((page) => [cleanPagePath(page), page]))
  const errors = []
  for (const [page, links] of Object.entries(linksByPage)) {
    if (!links.length) continue
    const hrefs = links.map((link) => link.href).sort().join(' ')
    for (const { hreflang, href } of links) {
      const target = byCleanPath.get(href)
      if (!target) {
        errors.push(`[Language Alternates] ${page} links to a missing ${hreflang} page: ${href}`)
        continue
      }
      const targetHrefs = (linksByPage[target] ?? []).map((link) => link.href).sort().join(' ')
      if (targetHrefs !== hrefs) {
        errors.push(`[Language Alternates] ${page} and ${target} do not declare the same language pair`)
      }
    }
  }
  return errors
}
