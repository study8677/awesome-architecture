import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const scenarios=fs.readFileSync(new URL('../.preview-v2/scenarios.js',import.meta.url),'utf8')
const app=fs.readFileSync(new URL('../.preview-v2/app.js',import.meta.url),'utf8')
const reader=fs.readFileSync(new URL('../.preview-v2/reader.js',import.meta.url),'utf8')
// The real link builder of the reader, so the test follows its routes.
const readerLink=reader.match(/^function readerLink\([\s\S]*?\n\}/m)[0]

function element(){
  return {
    innerHTML:'',
    style:{},
    dataset:{},
    classList:{add(){},remove(){},toggle(){},contains:()=>false},
    setAttribute(){},
    getAttribute:()=>null,
    removeAttribute(){},
    focus(){},
    closest:()=>null,
    showModal(){},
    close(){}
  }
}

function renderLearn(topics,hash='#learn'){
  const elements={}
  const $=selector=>elements[selector]||(elements[selector]=element())
  // Chapter counts of the six groups in .vitepress/data/catalog.ts (40 in total).
  const sizes=[9,8,5,4,8,6]
  let n=0
  const groups=sizes.map(size=>Array.from({length:size},()=>{n++;return {text:String(n).padStart(2,'0')+' · Chapter '+n,link:'/tutorial/'+n}}))
  const catalog={groups,templates:[],cases:Array.from({length:6},(_,i)=>({link:'/cases/'+i})),topics,supplements:[]}
  const context=vm.createContext({
    catalog,
    icons:new Proxy({},{get:(_,key)=>String(key)}),
    matchMedia:()=>({matches:false,addEventListener(){}}),
    localStorage:{getItem:()=>null,setItem(){}},
    sessionStorage:{getItem:()=>null,setItem(){}},
    document:{documentElement:{dataset:{}},title:'',querySelector:$,querySelectorAll:()=>[],addEventListener(){}},
    window:{addEventListener(){},scrollTo(){}},
    history:{replaceState(){}},
    location:{protocol:'https:',href:'https://example.test/awesome-architecture/',hash},
    ResizeObserver:class{observe(){}disconnect(){}},
    URL,
    resetReader(){},
    openReader:()=>false,
    mountComments(){},
    setCanonicalMetadata(){},
    syncCommentsTheme(){},
    commentsMarkup:()=>'',
    englishHref:()=>'/en/',
    GISCUS_RETURN_KEY:'giscus-return'
  })
  vm.runInContext(readerLink,context)
  vm.runInContext(scenarios,context)
  vm.runInContext(app,context)
  return $('main').innerHTML
}

const T01={text:'T01 · 训练方案不是算法排行榜：先把决策分层',link:'/tutorial/T01-训练方案不是算法排行榜先把决策分层'}
const sections=html=>html.split('<details').slice(1)
const links=parts=>parts.reduce((sum,part)=>sum+(part.match(/<a /g)||[]).length,0)

test('the learning page lists supplemental topics in their own group after the six chapter groups',()=>{
  const html=renderLearn([T01])
  const parts=sections(html)
  assert.equal(parts.length,7)
  assert.equal(links(parts.slice(0,6)),40,'all 40 chapters stay')
  for(let i=0;i<6;i++)assert.match(parts[i],new RegExp('<span class="num">0'+(i+1)+'</span>'))
  assert.match(parts[6],/专题/)
  assert.doesNotMatch(parts[6],/<span class="num">07<\/span>/,'topics are not numbered as a seventh chapter group')
  assert.equal(html.split(T01.text).length-1,1,'T01 appears exactly once')
  assert.ok(parts[6].includes('href="#read/tutorial/T01"'),'T01 opens its reader destination')
  assert.match(parts[0],/^ open>/,'#learn still opens the first chapter group')
  assert.doesNotMatch(parts[6],/^ open>/)
})

test('an empty topic catalog does not add an empty group',()=>{
  const parts=sections(renderLearn([]))
  assert.equal(parts.length,6)
  assert.equal(links(parts),40)
  assert.doesNotMatch(parts.join(''),/专题/)
})

test('#learn/6 opens the topic group',()=>{
  const parts=sections(renderLearn([T01],'#learn/6'))
  assert.match(parts[6],/^ open>/)
  assert.ok(parts.slice(0,6).every(part=>!part.startsWith(' open>')))
})
