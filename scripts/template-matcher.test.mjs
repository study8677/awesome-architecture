import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const app=fs.readFileSync(new URL('../.preview-v2/app.js',import.meta.url),'utf8')
const source=app.match(/^function match\(row,q\)\{[\s\S]*?\n\}/m)?.[0]
assert.ok(source,'match(row,q) exists in .preview-v2/app.js')
const context=vm.createContext({})
vm.runInContext(source,context)
const {match}=context

const rag={slug:'rag-knowledge-base',name:'RAG 知识库',desc:'切块 · 向量检索 · 重排'}
const other={slug:'ai-agent-platform',name:'AI Agent / 工作流',desc:'行动循环 · 工具 · 记忆'}

test('retains the RAG template for successive slug prefixes, including mixed case',()=>{
 for(const q of ['rag','rag-','rag-k','rag-know','rag-knowledge','rag-knowledge-base','RAG-','RAG-Know']){
  assert.equal(match(rag,q),true,`expected ${q} to match`)
 }
})

test('preserves Chinese keyword, whitespace token and complete-slug searches',()=>{
 assert.equal(match(rag,'知识库'),true)
 assert.equal(match(rag,'向量检索'),true)
 assert.equal(match(rag,'rag knowledge'),true)
 assert.equal(match(rag,'RAG-KNOWLEDGE-BASE'),true)
})

test('does not match unrelated templates or queries',()=>{
 assert.equal(match(rag,'rag-unknown'),false)
 assert.equal(match(rag,'payment'),false)
 assert.equal(match(other,'rag-'),false)
 assert.equal(match(rag,'rag knowledge missing'),false)
})
