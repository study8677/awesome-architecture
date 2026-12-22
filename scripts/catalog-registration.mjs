// 模板目录与 .vitepress/data/catalog.ts 的注册项是否一一对应。
// 该清单同时驱动中英侧边栏和架构探索器:没注册的模板两处都看不到。
// 这里只做纯函数,文件读取留给调用方,便于用合成数据测试。

export const CATALOG_FILE = '.vitepress/data/catalog.ts'

// 用正则而不是 import:本脚本以 `node scripts/check-docs.mjs` 运行(CI 为 Node 22),
// 不经过 TypeScript 转译。先截出 TEMPLATE_CATALOG 数组,避免读到接口里的 `slug: string`。
export function catalogSlugsFrom(source) {
  const declaration = source.indexOf('TEMPLATE_CATALOG')
  if (declaration === -1) return null
  const open = source.indexOf('[', declaration)
  const close = source.indexOf('\n]', open)
  if (open === -1 || close === -1) return null
  return [...source.slice(open, close).matchAll(/slug:\s*'([^']+)'/g)].map((match) => match[1])
}

export function checkCatalogRegistration({ templateDirs, catalogSlugs, exceptions = [] }) {
  const errors = []

  if (catalogSlugs === null) {
    errors.push(`[Catalog Registration] Could not read TEMPLATE_CATALOG from ${CATALOG_FILE}`)
    return errors
  }

  const skipped = new Set(exceptions)
  const formal = templateDirs.filter((dir) => !skipped.has(dir))
  const registered = new Set(catalogSlugs)

  const duplicates = [...new Set(catalogSlugs.filter((slug, i) => catalogSlugs.indexOf(slug) !== i))].sort()
  for (const slug of duplicates) {
    errors.push(
      `[Catalog Registration] ${CATALOG_FILE} registers "${slug}" more than once; keep one entry per template`,
    )
  }

  for (const dir of formal.filter((dir) => !registered.has(dir)).sort()) {
    errors.push(
      `[Catalog Registration] templates/${dir}/ has no entry in TEMPLATE_CATALOG (${CATALOG_FILE}); ` +
        `add one with slug: '${dir}' or it stays out of the sidebars and the explorer`,
    )
  }

  const dirs = new Set(formal)
  for (const slug of [...registered].filter((slug) => !dirs.has(slug)).sort()) {
    errors.push(
      `[Catalog Registration] TEMPLATE_CATALOG registers "${slug}", but templates/${slug}/ does not exist; ` +
        `the sidebar and explorer links point nowhere`,
    )
  }

  return errors
}
