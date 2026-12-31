#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { createMarkdownRenderer } from 'vitepress'
import { missingTemplateSections } from './check-docs-structure.mjs'
import { quizAnswerErrors } from './quiz-answers.mjs'
import { languageAlternates, validateAlternateLinks } from '../.vitepress/i18n.mjs'

import { CATALOG_FILE, catalogSlugsFrom, checkCatalogRegistration } from './catalog-registration.mjs'

const ROOT = process.cwd()
const errors = []
// Use VitePress's Markdown rules without initializing syntax highlighting.
const md = await createMarkdownRenderer(ROOT, { highlight: () => '' })

function stripFencedCode(markdown, relativePath) {
  const lines = markdown.split(/\r?\n/)
  const tokens = md.parse(markdown, { path: path.join(ROOT, relativePath), relativePath })
  for (const token of tokens) {
    if (token.type === 'fence' && token.map) {
      lines.fill('', token.map[0], token.map[1])
    }
  }
  return lines.join('\n')
}

function walkMd(dir) {
  const results = []
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...walkMd(rel))
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(rel)
    }
  }
  return results.sort()
}

// 1. 中英双语文件 100% 对齐检查
for (const section of ['tutorial', 'templates', 'cases']) {
  const zhFiles = walkMd(section).filter((f) => f !== 'templates/_TEMPLATE.md')
  const enFiles = walkMd(`en/${section}`).map((f) => f.replace(/^en\//, ''))

  const zhSet = new Set(zhFiles)
  const enSet = new Set(enFiles)

  for (const f of zhFiles) {
    if (!enSet.has(f)) errors.push(`[Bilingual Parity] Missing English file: en/${f}`)
  }
  for (const f of enFiles) {
    if (!zhSet.has(f)) errors.push(`[Bilingual Parity] Extra English file without Chinese counterpart: en/${f}`)
  }

  // 2. 交互组件 (<Quiz> / <DecisionCard>) 数量对齐检查
  for (const f of zhFiles) {
    if (!enSet.has(f)) continue
    const zhContent = stripFencedCode(fs.readFileSync(path.join(ROOT, f), 'utf-8'), f)
    const enContent = stripFencedCode(fs.readFileSync(path.join(ROOT, 'en', f), 'utf-8'), `en/${f}`)

    const zhQuiz = (zhContent.match(/<Quiz\b/g) || []).length
    const enQuiz = (enContent.match(/<Quiz\b/g) || []).length
    if (zhQuiz !== enQuiz) {
      errors.push(`[Component Parity] <Quiz> count mismatch in ${f}: zh=${zhQuiz}, en=${enQuiz}`)
    }

    const zhDc = (zhContent.match(/<DecisionCard\b/g) || []).length
    const enDc = (enContent.match(/<DecisionCard\b/g) || []).length
    if (zhDc !== enDc) {
      errors.push(`[Component Parity] <DecisionCard> count mismatch in ${f}: zh=${zhDc}, en=${enDc}`)
    }
  }

  // 2b. <Quiz> 字面量答案下标必须落在选项范围内（中英各自检查，不要求选项顺序一致）
  for (const f of [...zhFiles, ...enFiles.map((f) => `en/${f}`)]) {
    const content = stripFencedCode(fs.readFileSync(path.join(ROOT, f), 'utf-8'), f)
    for (const { line, answer, count } of quizAnswerErrors(content)) {
      errors.push(`[Quiz Answer] ${f}:${line} answer=${answer} is out of range for ${count} option(s)`)
    }
  }
}

// 3. 正式架构模板 14 段结构检查
const NON_STANDARD_TEMPLATE_DIRS = new Set(['ai-native-organization'])
for (const prefix of ['templates', 'en/templates']) {
  for (const entry of fs.readdirSync(path.join(ROOT, prefix), { withFileTypes: true })) {
    if (!entry.isDirectory() || NON_STANDARD_TEMPLATE_DIRS.has(entry.name)) continue
    const file = path.posix.join(prefix, entry.name, 'README.md')
    const content = fs.readFileSync(path.join(ROOT, file), 'utf-8')
    // 先剥离围栏代码块，避免示例中的 "## 7. Example" 误满足结构检查
    for (const section of missingTemplateSections(content)) {
      if (section <= 13) {
        errors.push(`[Template Structure] ${file} is missing section "## ${section}."`)
      } else {
        errors.push(`[Template Structure] ${file} is missing section 14 (Reference Prototypes)`)
      }
    }
  }
}

// 4. 英文站跨语言内链与 GitHub 硬编码中文源码链接检查
function checkEnLink(file, rawLink) {
  if (!rawLink || rawLink.startsWith('#') || rawLink.startsWith('mailto:')) return
  if (rawLink.startsWith('http://') || rawLink.startsWith('https://')) {
    if (
      rawLink.includes('github.com/study8677/awesome-architecture/blob/main/') ||
      rawLink.includes('github.com/study8677/awesome-architecture/tree/main/')
    ) {
      if (!rawLink.endsWith('templates/_TEMPLATE.md') && !rawLink.endsWith('/README.md')) {
        errors.push(`[EN Hardcoded GitHub Link] ${file} -> ${rawLink}`)
      } else if (
        rawLink.includes('/tutorial/') ||
        (rawLink.includes('/templates/') && !rawLink.endsWith('templates/_TEMPLATE.md')) ||
        rawLink.includes('/cases/')
      ) {
        errors.push(`[EN Hardcoded GitHub Link] ${file} -> ${rawLink}`)
      }
    }
    return
  }
  const cleanTarget = rawLink.split('#')[0]
  if (!cleanTarget) return
  if (cleanTarget.startsWith('/')) {
    if (cleanTarget !== '/' && !cleanTarget.startsWith('/en/')) {
      errors.push(`[Cross-Locale Link] ${file} points to non-EN root path: ${rawLink}`)
    }
  } else {
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), cleanTarget))
    if (resolved !== 'en' && !resolved.startsWith('en/')) {
      errors.push(`[Cross-Locale Link] ${file} points outside en/: ${rawLink} (${resolved})`)
    }
  }
}

// 剥掉最多 max 层引用块前缀 "> ",返回 [剥掉的层数, 剩下的文字]
function unquote(line, max = Infinity) {
  let depth = 0
  let m
  while (depth < max && (m = line.match(/^ {0,3}> ?/))) {
    line = line.slice(m[0].length)
    depth++
  }
  return [depth, line]
}

// 去掉引用块前缀、围栏代码块和行内代码,示例里的链接语法不算真正的链接;
// 引用块里的定义和围栏同样生效,引用块结束时里面没关上的围栏也随之结束
function stripCode(content) {
  const out = []
  let fence = null
  for (const raw of content.split('\n')) {
    if (fence) {
      const [depth, line] = unquote(raw, fence.depth)
      if (depth < fence.depth) {
        fence = null
      } else {
        const m = line.match(/^ {0,3}(`{3,}|~{3,})\s*$/)
        if (m && m[1][0] === fence.marker[0] && m[1].length >= fence.marker.length) fence = null
        out.push('')
        continue
      }
    }
    const [depth, line] = unquote(raw)
    const m = line.match(/^ {0,3}(`{3,}|~{3,})/)
    if (m) {
      fence = { marker: m[1], depth }
      out.push('')
    } else {
      out.push(line.replace(/`[^`\n]*`/g, ''))
    }
  }
  return out.join('\n')
}

// CommonMark 引用式链接标签:不区分大小写,连续空白视为一个空格
const normalizeLabel = (label) => label.trim().replace(/\s+/g, ' ').toLowerCase()

const enAllFiles = walkMd('en')
const linkRe = /\]\(([^)]+)\)/g
// 标签可以跨行,但不能跨过空行(空行会结束段落)
const LABEL = /(?:[^\]\n]|\n(?![ \t]*\n))/.source
const refDefRe = new RegExp(`^ {0,3}\\[(${LABEL}+)\\]:[ \\t]*(?:\\n[ \\t]*)?<?([^\\s>]+)>?.*$`, 'gm')
const fullRefRe = new RegExp(`\\[${LABEL}*\\]\\[(${LABEL}*)\\]`, 'g')
const shortcutRefRe = new RegExp(`\\[(${LABEL}+)\\](?![[(])`, 'g')
for (const file of enAllFiles) {
  const content = fs.readFileSync(path.join(ROOT, file), 'utf-8')
  const prose = stripCode(content)
  for (const match of prose.matchAll(linkRe)) {
    checkEnLink(file, match[1].trim())
  }

  // 引用式链接 [text][label] / [label][] / [label]:只检查真正被用到的定义
  const definitions = new Map()
  for (const match of prose.matchAll(refDefRe)) {
    const label = normalizeLabel(match[1])
    if (label && !definitions.has(label)) definitions.set(label, match[2])
  }
  if (definitions.size === 0) continue
  // 去掉定义行再找用法;段落中间的 "[label]:" 不是定义,而是用法
  const body = prose.replace(refDefRe, '')
  const used = new Set()
  for (const match of body.matchAll(fullRefRe)) {
    // [label][] 的标签就是前面的文字
    const label = match[1].trim() ? match[1] : match[0].slice(1, match[0].indexOf(']'))
    used.add(normalizeLabel(label))
  }
  for (const match of body.matchAll(shortcutRefRe)) used.add(normalizeLabel(match[1]))
  for (const [label, target] of definitions) {
    if (used.has(label)) checkEnLink(file, target)
  }
}

// 5. 语言互链(hreflang)检查:链接只能指向真实页面,且中英两侧必须声明同一对语言
const pageFiles = [
  'index.md',
  ...['tutorial', 'templates', 'cases'].flatMap((section) => walkMd(section)),
  ...walkMd('en'),
].filter((file) => file !== 'templates/_TEMPLATE.md')
const pageSet = new Set(pageFiles)
const linksByPage = Object.fromEntries(
  pageFiles.map((file) => [file, languageAlternates(file, (candidate) => pageSet.has(candidate))]),
)
errors.push(...validateAlternateLinks(linksByPage, pageFiles))

// 6. 正式模板目录与 TEMPLATE_CATALOG 注册项的一一对应检查
// 目录与清单文件都可能不存在(本脚本的测试夹具就是只有 en/ 的最小目录),
// 读不到按 null 传下去:有正式模板却没有清单才是错误,两边都空就无从检查。
function readIfPresent(relative) {
  try {
    return fs.readFileSync(path.join(ROOT, relative), 'utf-8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}
const catalogSource = readIfPresent(CATALOG_FILE)
errors.push(
  ...checkCatalogRegistration({
    templateDirs: fs
      .readdirSync(path.join(ROOT, 'templates'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name),
    catalogSlugs: catalogSource === null ? null : catalogSlugsFrom(catalogSource),
    exceptions: [...NON_STANDARD_TEMPLATE_DIRS],
  }),
)

if (errors.length > 0) {
  console.error(`❌ Documentation check failed with ${errors.length} issue(s):\n`)
  for (const err of errors) {
    console.error(`  - ${err}`)
  }
  process.exit(1)
} else {
  console.log('✅ Documentation check passed: 100% bilingual parity, component parity, 14-section template structure, catalog registration, clean locale links, and reciprocal language alternates.')
}
