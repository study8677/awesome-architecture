import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { CATALOG_FILE, catalogSlugsFrom, checkCatalogRegistration, stripComments } from './catalog-registration.mjs'

const EXCEPTIONS = ['ai-native-organization']
const catalog = fs.readFileSync(new URL(`../${CATALOG_FILE}`, import.meta.url), 'utf8')

function run({ templateDirs, catalogSlugs }) {
  return checkCatalogRegistration({ templateDirs, catalogSlugs, exceptions: EXCEPTIONS })
}

test('the repository itself: every formal template is registered once', () => {
  const slugs = catalogSlugsFrom(catalog)
  const dirs = fs
    .readdirSync(new URL('../templates', import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
  assert.ok(slugs.length > 0, 'TEMPLATE_CATALOG parsed as empty')
  assert.deepEqual(run({ templateDirs: dirs, catalogSlugs: slugs }), [])
})

test('catalogSlugsFrom skips the interface field and reads only the array', () => {
  const source = [
    'export interface TemplateCatalogItem {',
    '  slug: string',
    '}',
    'export const TEMPLATE_CATALOG: TemplateCatalogItem[] = [',
    "  { slug: 'alpha' },",
    "  { slug: 'beta' },",
    ']',
    "export const after = [{ slug: 'not-a-template' }]",
  ].join('\n')
  assert.deepEqual(catalogSlugsFrom(source), ['alpha', 'beta'])
  assert.equal(catalogSlugsFrom('const other = 1'), null)
})

test('catalogSlugsFrom takes the array after `=`, not the one in the type', () => {
  // `TemplateCatalogItem[]` 里也有一对括号,从声明处直接找 `[` 会先撞上它。
  const typed = 'export const TEMPLATE_CATALOG: TemplateCatalogItem[] = [{ slug: "alpha" }]'
  assert.deepEqual(catalogSlugsFrom(typed), ['alpha'])
  // 结尾按括号配对找,所以 `]` 不必单独占一行,数组之后的内容也读不进来。
  const inline = "const TEMPLATE_CATALOG = [{ slug: 'alpha', tags: ['x'] }]; const other = [{ slug: 'nope' }]"
  assert.deepEqual(catalogSlugsFrom(inline), ['alpha'])
  assert.equal(catalogSlugsFrom('const TEMPLATE_CATALOG = [{ slug: "alpha" }'), null)
})

test('a missing catalog is an error only when there are templates to register', () => {
  // check-docs.mjs 的引用式链接测试在只有 en/ 的临时目录里跑,那里没有 catalog.ts。
  assert.deepEqual(run({ templateDirs: [], catalogSlugs: null }), [])
  assert.deepEqual(run({ templateDirs: EXCEPTIONS, catalogSlugs: null }), [])
})

test('a template without a catalog entry is reported', () => {
  // 正是这个合成场景漏过了旧检查:双语齐全、14 段齐全,但没注册。
  const errors = run({ templateDirs: ['alpha', 'synthetic-system'], catalogSlugs: ['alpha'] })
  assert.equal(errors.length, 1)
  assert.match(errors[0], /templates\/synthetic-system\/ has no entry in TEMPLATE_CATALOG/)
  assert.match(errors[0], /slug: 'synthetic-system'/)
})

test('a catalog entry without a template directory is reported', () => {
  const errors = run({ templateDirs: ['alpha'], catalogSlugs: ['alpha', 'removed-system'] })
  assert.equal(errors.length, 1)
  assert.match(errors[0], /registers "removed-system", but templates\/removed-system\/ does not exist/)
})

test('a slug registered twice is reported once', () => {
  const errors = run({ templateDirs: ['alpha'], catalogSlugs: ['alpha', 'alpha'] })
  assert.equal(errors.length, 1)
  assert.match(errors[0], /registers "alpha" more than once/)
})

test('the ai-native-organization exception stays unregistered', () => {
  assert.deepEqual(run({ templateDirs: ['alpha', 'ai-native-organization'], catalogSlugs: ['alpha'] }), [])
})

test('an unreadable catalog is an error, not a silent pass', () => {
  assert.deepEqual(run({ templateDirs: ['alpha'], catalogSlugs: null }), [
    `[Catalog Registration] Could not read TEMPLATE_CATALOG from ${CATALOG_FILE}`,
  ])
})

test('a commented-out entry does not count as registered', () => {
  // 评审场景:整条 ai-chat-product 被注释掉,旧正则仍从注释里读到 slug,检查照样通过。
  const lines = catalog.split(/\r?\n/)
  // 引号写法不该影响定位:catalog.ts 把 slug 改成双引号时这条测试也得照常跑。
  const slugLine = /slug:\s*(?:'ai-chat-product'|"ai-chat-product"|`ai-chat-product`)/
  const start = lines.findIndex((line) => slugLine.test(line)) - 1
  assert.ok(start > 0, 'the ai-chat-product entry was not found')
  const end = lines.indexOf('  },', start)
  assert.ok(end > start, 'the end of the ai-chat-product entry was not found')
  const commented = lines.map((line, n) => (n >= start && n <= end ? `  //${line}` : line)).join('\n')
  assert.ok(!catalogSlugsFrom(commented).includes('ai-chat-product'), 'a commented-out slug still counted')

  const blockCommented = [
    'export const TEMPLATE_CATALOG = [',
    "  { slug: 'alpha' },",
    "  /* { slug: 'beta' }, */",
    "  /* several lines",
    "     { slug: 'gamma' },",
    '  */',
    ']',
  ].join('\n')
  assert.deepEqual(catalogSlugsFrom(blockCommented), ['alpha'])
})

test('a double-quoted or backquoted slug is a real entry', () => {
  const source = [
    'export const TEMPLATE_CATALOG = [',
    '  { slug: "alpha" },',
    "  { slug: 'beta' },",
    '  { slug: `gamma` },',
    ']',
  ].join('\n')
  assert.deepEqual(catalogSlugsFrom(source), ['alpha', 'beta', 'gamma'])
  assert.deepEqual(run({ templateDirs: ['alpha', 'beta', 'gamma'], catalogSlugs: catalogSlugsFrom(source) }), [])
})

test('a // inside a string is not a comment', () => {
  // desc 里的链接最常见:天真的注释剥离会把本行后半截吃掉,连带丢掉 slug。
  const source = [
    'export const TEMPLATE_CATALOG = [',
    "  { slug: 'alpha', desc: 'see https://example.com/a' },",
    '  { slug: "beta", desc: "https://example.com/b" },',
    ']',
  ].join('\n')
  assert.deepEqual(catalogSlugsFrom(source), ['alpha', 'beta'])
})

test('stripComments keeps the file length and the line breaks', () => {
  const source = "const a = 1 // note\nconst b = '/* not a comment */'\n/* two\n   lines */\nconst c = 2\n"
  const stripped = stripComments(source)
  assert.equal(stripped.length, source.length)
  assert.equal(stripped.split('\n').length, source.split('\n').length)
  assert.match(stripped, /const a = 1 {8}\n/)
  assert.ok(stripped.includes("'/* not a comment */'"))
  assert.ok(!stripped.includes('two'))
})

test('several problems at once are all reported', () => {
  const errors = run({
    templateDirs: ['alpha', 'synthetic-system'],
    catalogSlugs: ['alpha', 'alpha', 'removed-system'],
  })
  assert.equal(errors.length, 3)
})
