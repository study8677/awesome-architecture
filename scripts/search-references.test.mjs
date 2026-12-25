import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import * as data from '../.vitepress/data/catalog.ts'

const preview=readFileSync(new URL('../.preview-v2/preview.mjs',import.meta.url),'utf8')
const app=readFileSync(new URL('../.preview-v2/app.js',import.meta.url),'utf8')
const reader=readFileSync(new URL('../.preview-v2/reader.js',import.meta.url),'utf8')
const scenarios=readFileSync(new URL('../.preview-v2/scenarios.js',import.meta.url),'utf8')
const scenes=new Function(`${scenarios}\nreturn scenes`)()
const catalogSrc=preview.match(/^const groups=[\s\S]*?(?=^const docs=)/m)[0]
const catalog=new Function('data',`${catalogSrc}\nreturn catalog`)(data)
const fn=(src,name)=>src.match(new RegExp(`^function ${name}\\([^]*?\\n\\}`,'m'))[0]
const siteRoot=new URL('https://example.test/awesome-architecture/')
const {groups,templates,cases}=catalog
const lessons=groups.flat()
const featuredTemplates=['ai-chat-product','rag-knowledge-base','ecommerce-platform','realtime-chat','ai-agent-platform','payment-system'].map(slug=>templates.find(t=>t.slug===slug))
function search(query){
 const output={innerHTML:''}
 const $=selector=>selector==='#query'?{value:query}:output
 new Function('catalog','groups','templates','cases','lessons','featuredTemplates','$','siteRoot','sceneUrl','icon','scenes',
  `${fn(reader,'readerLink')}\n${app.match(/^const original=.*$/m)[0]}\n${app.match(/^const doc=.*$/m)[0]}\n${app.match(/^const caseId=.*$/m)[0]}\n${app.match(/^const caseScene=.*$/m)[0]}\n${fn(app,'match')}\n${fn(app,'results')}\nresults()`
 )(catalog,groups,templates,cases,lessons,featuredTemplates,$,siteRoot,(id,s,k)=>`#case/${id}/${s}/${k}`,()=> '',scenes)
 return [...output.innerHTML.matchAll(/<a href="([^"]+)"><small>[^<]*<\/small>([^<]*)<\/a>/g)].map(([,href,title])=>({href,title}))
}

for(const [query,path] of [['术语表','/tutorial/术语表'],['触发信号','/tutorial/演进触发信号']]){
 test(`global search finds ${query} once and links to its original page`,()=>{
  const expected=data.zhTutorial.find(item=>item.link===path)
  assert.ok(expected)
  assert.ok(existsSync(new URL('..'+path+'.md',import.meta.url)))
  const hits=search(query).filter(item=>item.title===expected.text)
  assert.deepEqual(hits,[{href:new URL('.'+path+'.html',siteRoot).href,title:expected.text}])
 })
}

test('non-numbered reference pages do not share an incomplete reader route',()=>{
 const readerLink=new Function(`${fn(reader,'readerLink')}\nreturn readerLink`)()
 assert.equal(readerLink('/tutorial/术语表'),'')
 assert.equal(readerLink('/tutorial/演进触发信号'),'')
 assert.equal(readerLink('/tutorial/01-为什么先有架构思维'),'#read/tutorial/01')
 assert.equal(readerLink(data.zhTutorialTraining[0].link),'#read/tutorial/T01')
})

test('chapter groups, topic and template search, and default suggestions remain intact',()=>{
 assert.equal(groups.length,6)
 assert.equal(lessons.length,40)
 assert.ok(search('T01').some(item=>item.href==='#read/tutorial/T01'))
 assert.ok(search('支付系统').some(item=>item.href==='#read/templates/payment-system'))
 assert.deepEqual(search('').map(item=>item.title),[cases[0],lessons[0],...featuredTemplates].map(item=>item.name||item.text))
})
