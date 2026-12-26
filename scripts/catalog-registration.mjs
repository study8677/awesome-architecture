// 模板目录与 .vitepress/data/catalog.ts 的注册项是否一一对应。
// 该清单同时驱动中英侧边栏和架构探索器:没注册的模板两处都看不到。
// 这里只做纯函数,文件读取留给调用方,便于用合成数据测试。

export const CATALOG_FILE = '.vitepress/data/catalog.ts'

// 注释里的 slug 不算注册项:把 // 与 /* */ 换成等长空格后再匹配,
// 这样被注释掉的条目不会被当成已注册,文件内的偏移量也保持不变。
// 扫描时要跳过字符串,否则 desc 里的 `https://…` 会被当作注释开头而截断本行。
const QUOTES = new Set(['\'', '"', '`'])

// 字符串字面量的结束位置(收尾引号之后的那一位)。剥注释和配对括号都要跳过字符串。
function endOfString(source, start) {
  const quote = source[start]
  let i = start + 1
  while (i < source.length) {
    if (source[i] === '\\') {
      i += 2
      continue
    }
    i += 1
    if (source[i - 1] === quote) break
    if (quote !== '`' && source[i - 1] === '\n') break // 未闭合的引号不吃掉后面整段
  }
  return i
}

export function stripComments(source) {
  let out = ''
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (QUOTES.has(ch)) {
      const end = Math.min(endOfString(source, i), source.length)
      out += source.slice(i, end)
      i = end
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
// 数组从 `=` 之后的第一个 `[` 开始,不能直接找 `[`:类型标注 `TemplateCatalogItem[]`
// 里也有一个。结尾按括号配对找,不假设 `]` 自己占一行。
export function catalogSlugsFrom(source) {
  const code = stripComments(source)
  const declaration = code.indexOf('TEMPLATE_CATALOG')
  if (declaration === -1) return null
  const assign = code.indexOf('=', declaration)
  if (assign === -1) return null
  const open = code.indexOf('[', assign)
  if (open === -1) return null
  const close = matchingBracket(code, open)
  if (close === -1) return null
  const entries = code.slice(open, close).matchAll(/slug:\s*(?:'([^']+)'|"([^"]+)"|`([^`]+)`)/g)
  return [...entries].map((match) => match[1] ?? match[2] ?? match[3])
}

// code[open] 处 `[` 的配对 `]` 的位置;没配上返回 -1。字符串里的括号不算。
function matchingBracket(code, open) {
  let depth = 0
  for (let i = open; i < code.length; i += 1) {
    const ch = code[i]
    if (QUOTES.has(ch)) {
      i = endOfString(code, i) - 1
      continue
    }
    if (ch === '[') depth += 1
    else if (ch === ']') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  return -1
}

export function checkCatalogRegistration({ templateDirs, catalogSlugs, exceptions = [] }) {
  const errors = []
  const skipped = new Set(exceptions)
  const formal = templateDirs.filter((dir) => !skipped.has(dir))

  // 没有正式模板目录就无从对照:清单读不到也不算错(check-docs.mjs 的测试夹具是
  // 只有 en/ 的最小目录,没有 catalog.ts,那里本来就没有模板要注册)。
  if (catalogSlugs === null) {
    if (formal.length > 0) {
      errors.push(`[Catalog Registration] Could not read TEMPLATE_CATALOG from ${CATALOG_FILE}`)
    }
    return errors
  }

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
