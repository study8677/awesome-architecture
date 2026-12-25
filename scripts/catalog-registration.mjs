// 模板目录与 .vitepress/data/catalog.ts 的注册项是否一一对应。
// 该清单同时驱动中英侧边栏和架构探索器:没注册的模板两处都看不到。
// 这里只做纯函数,文件读取留给调用方,便于用合成数据测试。

export const CATALOG_FILE = '.vitepress/data/catalog.ts'

// 注释里的 slug 不算注册项:把 // 与 /* */ 换成等长空格后再匹配,
// 这样被注释掉的条目不会被当成已注册,文件内的偏移量也保持不变。
// 扫描时要跳过字符串,否则 desc 里的 `https://…` 会被当作注释开头而截断本行。
export function stripComments(source) {
  let out = ''
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (ch === '\'' || ch === '"' || ch === '`') {
      const quote = ch
      out += ch
      i += 1
      while (i < source.length) {
        if (source[i] === '\\') {
          out += source.slice(i, i + 2)
          i += 2
          continue
        }
        out += source[i]
        i += 1
        if (source[i - 1] === quote) break
        if (quote !== '`' && source[i - 1] === '\n') break // 未闭合的引号不吃掉后面整段
      }
      continue
    }
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') {
        out += ' '
        i += 1
      }
      continue
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2)
      const stop = end === -1 ? source.length : end + 2
      for (; i < stop; i += 1) out += source[i] === '\n' ? '\n' : ' '
      continue
    }
    out += ch
    i += 1
  }
  return out
}

// 用正则而不是 import:本脚本以 `node scripts/check-docs.mjs` 运行(CI 为 Node 22),
// 不经过 TypeScript 转译。先截出 TEMPLATE_CATALOG 数组,避免读到接口里的 `slug: string`。
// slug 的三种写法('…'、"…"、`…`)都接受:catalog.ts 用哪一种都不该报假缺失。
export function catalogSlugsFrom(source) {
  const code = stripComments(source)
  const declaration = code.indexOf('TEMPLATE_CATALOG')
  if (declaration === -1) return null
  const open = code.indexOf('[', declaration)
  const close = code.indexOf('\n]', open)
  if (open === -1 || close === -1) return null
  const entries = code.slice(open, close).matchAll(/slug:\s*(?:'([^']+)'|"([^"]+)"|`([^`]+)`)/g)
  return [...entries].map((match) => match[1] ?? match[2] ?? match[3])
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
