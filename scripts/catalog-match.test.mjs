import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const app = readFileSync(new URL('../.preview-v2/app.js', import.meta.url), 'utf8')
const catalogSrc = readFileSync(new URL('../.vitepress/data/catalog.ts', import.meta.url), 'utf8')

// The real matcher shared by the template library and the homepage search.
const matchSrc = app.match(/^function match\(row,q\)\{[\s\S]*?\n\}/m)?.[0]
assert.ok(matchSrc, 'match() missing from app.js')
const match = new Function(`${matchSrc}\nreturn match`)()

// Rows built the same way as .preview-v2/preview.mjs: {...t.zh, slug, cat}.
function templateRow(slug) {
  const block = catalogSrc.match(new RegExp(`slug: '${slug}',[\\s\\S]*?\\n  \\}`))?.[0]
  assert.ok(block, `${slug} missing from catalog.ts`)
  const zh = block.match(/zh: \{ name: '([^']*)', (?:sidebarText: '[^']*', )?desc: '([^']*)' \}/)
  const cat = block.match(/cat: '([^']*)'/)
  assert.ok(zh && cat, `${slug} metadata not found`)
  return { name: zh[1], desc: zh[2], slug, cat: cat[1] }
}

const rag = templateRow('rag-knowledge-base')
const gateway = templateRow('ai-gateway')

test('keeps the RAG template for successive slug prefixes while typing', () => {
  const slug = 'rag-knowledge-base'
  for (let i = 1; i <= slug.length; i++) {
    assert.ok(match(rag, slug.slice(0, i)), `"${slug.slice(0, i)}" should match`)
  }
})

test('slug prefixes ignore case and surrounding whitespace', () => {
  for (const q of ['RAG-', 'Rag-Know', '  rag-knowledge-B  ', 'RAG-KNOWLEDGE-BASE']) {
    assert.ok(match(rag, q), `"${q}" should match`)
  }
})

test('keeps keyword, token and complete-slug searches', () => {
  for (const q of ['知识库', '向量', 'rag', 'knowledge', 'base', 'rag 向量', 'RAG 知识库', 'rag-knowledge-base']) {
    assert.ok(match(rag, q), `"${q}" should match`)
  }
})

test('does not match a slug prefix that diverges', () => {
  for (const q of ['rag-x', 'rag-knowledge-bases', 'rag-base', 'knowledge-x']) {
    assert.equal(match(rag, q), false, `"${q}" should not match`)
  }
  for (const q of ['rag-', 'rag-know']) {
    assert.equal(match(gateway, q), false, `"${q}" should not match ${gateway.slug}`)
  }
})
