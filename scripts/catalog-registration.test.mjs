import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { CATALOG_FILE, catalogSlugsFrom, checkCatalogRegistration } from './catalog-registration.mjs'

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

test('several problems at once are all reported', () => {
  const errors = run({
    templateDirs: ['alpha', 'synthetic-system'],
    catalogSlugs: ['alpha', 'alpha', 'removed-system'],
  })
  assert.equal(errors.length, 3)
})
