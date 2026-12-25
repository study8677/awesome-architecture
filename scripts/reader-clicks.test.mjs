import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

// Any property or call on the stub yields the stub, enough to run fillReader without a DOM.
const stub=new Proxy(function(){},{
  get:(_,key)=>key===Symbol.toPrimitive?()=>0:key===Symbol.iterator?[][key].bind([]):stub,
  set:()=>true,
  apply:()=>stub,
  has:()=>true
})

test('modified clicks keep native navigation on TOC and diagram-index links across both document listeners',()=>{
  const listeners=[]
  let closed=0,replaced=0
  const dialog=new Proxy({open:false},{get:(target,key)=>key==='close'?()=>closed++:key in target?target[key]:stub,set:(target,key,value)=>{target[key]=value;return true}})
  const documentStub=new Proxy({
    querySelector:sel=>sel==='#board'?null:sel==='dialog'?dialog:stub,
    querySelectorAll:()=>[],
    createElement:()=>stub,
    getElementById:()=>null,
    addEventListener:(ev,handler)=>{if(ev==='click')listeners.push(handler)},
    documentElement:{dataset:{theme:'light'}},
    head:stub,
    body:{classList:{add:()=>{},remove:()=>{}}}
  },{get:(target,key)=>key in target?target[key]:stub,set:()=>true})
  const catalog={
    templates:Array.from({length:31},(_,i)=>({name:'N'+i,desc:'a · b',link:'/templates/'+i,cat:'all',slug:'s'+i})),
    cases:Array.from({length:3},(_,i)=>({name:'C'+i,desc:'a · b',link:'/cases/'+i,text:'a: b',slug:'c'+i})),
    groups:Array.from({length:11},()=>Array.from({length:2},()=>({name:'T',text:'T',link:'/tutorial/01',slug:'t'}))),
    topics:[],supplements:[]
  }
  const context=vm.createContext({
    document:documentStub,dialog,window:{addEventListener:()=>{},scrollTo:()=>{},innerHeight:800},
    localStorage:stub,sessionStorage:stub,URL,AbortController,
    history:{replaceState:()=>replaced++},location:{hash:'',protocol:'https:',href:'https://example.test/'},
    matchMedia:()=>({matches:false,addEventListener:()=>{}}),
    ResizeObserver:class{observe(){}disconnect(){}},
    MutationObserver:class{observe(){}disconnect(){}},
    IntersectionObserver:class{observe(){}disconnect(){}},
    requestAnimationFrame:()=>0,setTimeout:()=>0,setInterval:()=>0,
    catalog,icons:new Proxy({},{get:()=>''}),contentDB:null,innerHeight:800,scrollY:0
  })
  vm.runInContext(fs.readFileSync(new URL('../.preview-v2/scenarios.js',import.meta.url),'utf8'),context)
  vm.runInContext(fs.readFileSync(new URL('../.preview-v2/reader.js',import.meta.url),'utf8'),context)
  // app.js registers the global click listener before render() calls fillReader, which adds the reader listener.
  vm.runInContext(fs.readFileSync(new URL('../.preview-v2/app.js',import.meta.url),'utf8'),context)
  context.fillReader({body:''},'/templates/demo/README','',undefined)
  assert.equal(listeners.length,2,'both the global app and reader document click listeners must be installed')
  // The initial render() closes the dialog once; reset before counting click effects.
  closed=0
  replaced=0

  const click=(modifiers,scope='toc')=>{
    let prevented=false
    const link={tagName:'A',dataset:{jump:'第二节'},closest:selector=>{
      if(selector.split(',').map(s=>s.trim()).includes('button,a'))return link
      const cls=scope==='toc'?'.toc':scope==='results'?'.results':null
      return cls&&selector.split(',').map(s=>s.trim()).includes(cls)?{}:null
    }}
    const event={...modifiers,target:{closest:()=>link},preventDefault:()=>prevented=true}
    for(const listener of listeners)listener(event)
    return prevented
  }
  for(const key of ['ctrlKey','metaKey','shiftKey'])assert.equal(click({[key]:true}),false,key)
  assert.equal(replaced,0)
  assert.equal(closed,0)
  assert.equal(click({}),true)
  assert.equal(replaced,1)
  assert.equal(closed,2)
  // Diagram index links also carry data-jump but sit outside the TOC: modified
  // clicks use native navigation without closing the dialog or changing history.
  for(const key of ['ctrlKey','metaKey','shiftKey'])assert.equal(click({[key]:true},'results'),false,key)
  assert.equal(replaced,1)
  assert.equal(closed,2)
  assert.equal(click({},'results'),true)
  assert.equal(replaced,2)
  assert.equal(closed,4)
  // Other data-jump links outside the TOC and diagram index keep existing behavior:
  // the reader intercepts the jump and closes the dialog; the global listener skips
  // modified <a> clicks but the reader's close has already run.
  assert.equal(click({ctrlKey:true},'body'),true)
  assert.equal(replaced,3)
  assert.equal(closed,5)
})
