import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import * as data from '../.vitepress/data/catalog.ts'

const app=fs.readFileSync(new URL('../.preview-v2/app.js',import.meta.url),'utf8')
const scenarios=fs.readFileSync(new URL('../.preview-v2/scenarios.js',import.meta.url),'utf8')
const templates=data.TEMPLATE_CATALOG.map(t=>({...t.zh,slug:t.slug,cat:t.cat,link:'/templates/'+t.slug+'/README'}))
const expected=['ai-chat-product','rag-knowledge-base','ecommerce-platform','realtime-chat','ai-agent-platform','payment-system']
const groups=['zhTutorial','zhTutorialAdvanced','zhTutorialPractice','zhTutorialCollab','zhTutorialStack','zhTutorialOrg'].map(k=>data[k].filter(i=>/^\d\d/.test(i.text)))

function setup(items){
  const catalog={
    templates:items,
    groups,
    cases:data.zhCases.slice(1),
    topics:data.zhTutorialTraining,
    references:[],
    supplements:[{slug:'ai-native-organization',cat:'ai',name:'AI 原生组织专题',link:'/templates/ai-native-organization/README'}]
  }
  const element=()=>({innerHTML:'',textContent:'',value:'',classList:{remove(){}},setAttribute(){},focus(){},showModal(){},close(){}})
  const elements={
    header:element(),footer:element(),main:element(),dialog:element(),
    '#query':element(),'.results':element()
  }
  const context=vm.createContext({
    catalog,icons:new Proxy({},{get:(_,key)=>String(key)}),
    document:{documentElement:{dataset:{}},querySelector:s=>elements[s]??null,querySelectorAll:()=>[],addEventListener(){}},
    window:{addEventListener(){},scrollTo(){}},
    location:{protocol:'https:',href:'https://example.test/awesome-architecture/',hash:'#home'},
    localStorage:{getItem:()=>null},URL,
    matchMedia:()=>({matches:false,addEventListener(){}}),
    ResizeObserver:class{disconnect(){}},
    resetReader(){},readerLink:path=>path,setCanonicalMetadata(){}
  })
  vm.runInContext(scenarios,context)
  vm.runInContext(app,context)
  context.search()
  return {
    home:elements.main.innerHTML,
    results:elements['.results'].innerHTML,
    search(query){elements['#query'].value=query;context.results();return elements['.results'].innerHTML}
  }
}

const homeTiles=html=>Array.from(html.matchAll(/<a class="tile ([^"]+)" href="\/templates\/([^/]+)\/README"><div class="tileHead"><span class="badge"><svg[^>]*>([^<]+)<\/svg>/g),m=>[m[2],m[1],m[3]])
const searchTemplates=html=>Array.from(html.matchAll(/<a href="\/templates\/([^/]+)\/README"/g),m=>m[1])
const colors=['jade','violet','blue','orange','rose','sky']
const glyphs=['messages-square','book-open-text','shopping-cart','message-square-text','bot','credit-card']
const assertFeatured=({home,results},slugs=expected)=>{
  assert.deepEqual(homeTiles(home),slugs.map(slug=>{
    const i=expected.indexOf(slug)
    return [slug,colors[i],glyphs[i]]
  }))
  assert.deepEqual(searchTemplates(results),slugs)
  assert.match(results,/<small>案例<\/small>/)
  assert.match(results,/<small>教程<\/small>/)
}
const assertCount=(home,count)=>{
  assert.ok(home.includes('<strong>'+count+'</strong>个架构模板'),'homepage statistic')
  assert.ok(home.includes('查看全部 '+count+' 个'),'featured-section link')
}

test('current catalog preserves the six featured choices and exact order on both surfaces',()=>{
  const view=setup(templates)
  assertFeatured(view)
  assertCount(view.home,templates.length)
})

const extra={slug:'new-template',name:'New template',desc:'New',cat:'common',link:'/templates/new-template/README'}

test('prepending a template keeps the featured choices and appearance',()=>{
  assertFeatured(setup([extra,...templates]))
})

test('default suggestions stay stable on insertion and reorder; typed search is unchanged',()=>{
  for(const items of [[extra,...templates],[...templates].reverse()]){
    const view=setup(items)
    assert.deepEqual(searchTemplates(view.results),expected)
    assert.deepEqual(searchTemplates(view.search('ai-native-organization')),['ai-native-organization'])
    if(items.includes(extra))assert.deepEqual(searchTemplates(view.search('new-template')),['new-template'])
  }
})

test('both homepage counts reflect insertion, without counting supplemental material',()=>{
  assertCount(setup([extra,...templates]).home,templates.length+1)
})

test('reordering the catalog retains featured choices and their order',()=>{
  const view=setup([...templates].reverse())
  assertFeatured(view)
  assertCount(view.home,templates.length)
})

test('a removed featured template is omitted from both surfaces rather than replaced by another template',()=>{
  const view=setup(templates.filter(t=>t.slug!=='rag-knowledge-base'))
  assertFeatured(view,expected.filter(slug=>slug!=='rag-knowledge-base'))
  assertCount(view.home,templates.length-1)
})
