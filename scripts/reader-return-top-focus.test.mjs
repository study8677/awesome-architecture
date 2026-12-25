import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const stub=new Proxy(function(){},{
  get:(_,key)=>key===Symbol.toPrimitive?()=>0:key===Symbol.iterator?[][key].bind([]):stub,
  set:()=>true,
  apply:()=>stub
})

test('return-to-top resets URL, scrolls to top, and moves focus to article h1 without changing tab order',()=>{
  let onClick
  let replacedUrl=null
  let scrolled=null
  let focusedWith=null
  let mainHtml=''
  const heading={focus:(opts)=>{focusedWith=opts}}
  const main={className:'',set innerHTML(v){mainHtml=v},get innerHTML(){return mainHtml}}
  const demo={name:'Demo',text:'Demo',link:'/tutorial/01'}
  const context=vm.createContext({
    $:sel=>sel==='article h1'?heading:sel==='main'?main:sel==='.shelf [aria-current]'?{offsetTop:0}:stub,
    $$:()=>[],
    icon:()=>'',
    frame:()=>{},
    readerLink:()=>'#read/tutorial/01',
    readerSidebar:()=>'',
    readerLabel:item=>item.name||item.text||'',
    categories:{},
    subjects:['Topic 1'],
    glyphs:[],
    doc:p=>p,
    original:p=>p,
    scenes:[],
    lessons:[demo],
    templates:[],
    cases:[],
    catalog:{topics:[],supplements:[]},
    groups:[[demo]],
    contentDB:{'/tutorial/01':{body:'',tests:[],verdict:''}},
    dialog:stub,
    window:{scrollTo:(x,y)=>{scrolled=[x,y]},innerHeight:800,addEventListener:()=>{}},
    localStorage:stub,
    sessionStorage:stub,
    URL,
    scrollY:0,
    innerHeight:800,
    location:{hash:'#read/tutorial/01/sec-2'},
    history:{replaceState:(_,__,url)=>{replacedUrl=url}},
    document:{
      title:'',
      body:{classList:{add:()=>{},remove:()=>{}}},
      querySelector:sel=>sel==='article h1'?heading:sel==='main'?main:stub,querySelectorAll:()=>[],
      createElement:()=>stub,
      documentElement:stub,
      head:stub,
      getElementById:()=>null,
      addEventListener:(ev,handler)=>{if(ev==='click')onClick=handler}
    },
    AbortController
  })
  vm.runInContext(fs.readFileSync(new URL('../.preview-v2/reader.js',import.meta.url),'utf8'),context)
  context.openReader('tutorial','01','sec-2')
  assert.match(mainHtml,/<h1\b[^>]*\btabindex="-1"[^>]*>/,'article heading must have tabindex="-1" to preserve normal tab order')

  context.fillReader({body:''},'/tutorial/01','',undefined)
  scrolled=null
  let prevented=false
  const topBtn={dataset:{reader:'top'},closest:()=>null}
  onClick({target:{closest:()=>topBtn},preventDefault:()=>{prevented=true}})

  assert.equal(prevented,true)
  assert.equal(replacedUrl,'#read/tutorial/01')
  assert.deepEqual(scrolled,[0,0])
  assert.equal(focusedWith?.preventScroll,true)
})
