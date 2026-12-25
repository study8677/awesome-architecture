import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const read=name=>fs.readFileSync(new URL('../.preview-v2/'+name,import.meta.url),'utf8')
const source=read('reader.js')
const stub=new Proxy(function(){},{
  get:(_,key)=>key===Symbol.toPrimitive?()=>0:key===Symbol.iterator?[][key].bind([]):stub,
  set:()=>true,
  apply:()=>stub
})

function reader(){
  const list=['one','two'].map(slug=>({link:'/templates/'+slug,name:slug,cat:'demo'}))
  const classes=new Set(),skip=new EventTarget()
  const headings=[],requests=[],loadedSections=[]
  const state={focus:null,scrolls:[],markup:'',bodyFocuses:0}
  const bodyAttrs=new Map()
  const body={
    setAttribute:(name,value)=>bodyAttrs.set(name,value),
    removeAttribute:name=>bodyAttrs.delete(name),
    focus:()=>{
      assert.equal(bodyAttrs.get('tabindex'),'-1')
      state.focus=body
      state.bodyFocuses++
    }
  }
  const main={
    set innerHTML(value){
      state.markup=value
      const heading={
        focus:()=>state.focus=heading,
        scrollIntoView:options=>state.scrolls.push([heading,options.block])
      }
      headings.push(heading)
    }
  }
  const location={hash:''}
  const context=vm.createContext({
    $:selector=>selector==='main'?main:selector==='body'?body:selector==='.readerSkip'?skip:selector==='article h1'?headings.at(-1):stub,
    $$:()=>[],icon:()=>'',dialog:stub,window:stub,
    localStorage:stub,sessionStorage:stub,URL,AbortController,scrollY:0,innerHeight:0,
    contentDB:null,siteRoot:new URL('https://example.test/'),
    lessons:[],groups:[],subjects:[],cases:[],scenes:[],glyphs:[],templates:list,
    categories:{all:'all',demo:'demo'},catalog:{topics:[],supplements:[]},page:'',
    frame:()=>{},doc:link=>link,original:link=>'https://example.test'+link,sceneUrl:()=>'',location,
    fetch:()=>new Promise(resolve=>requests.push(resolve)),
    document:{title:'',body:{classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)}},
      documentElement:stub,head:stub,querySelector:()=>stub,querySelectorAll:()=>[],createElement:()=>stub,getElementById:()=>null,
      addEventListener:()=>{}},
    history:{replaceState:(_,__,hash)=>location.hash=hash}
  })
  vm.runInContext(source,context)
  context.fillReader=(_,__,section)=>loadedSections.push(section)
  return {
    classes,headings,state,location,body,bodyAttrs,loadedSections,
    async load(index){requests[index]({ok:true,json:()=>({body:''})});await new Promise(resolve=>setImmediate(resolve))},
    open(slug,section=''){
      context.resetReader()
      location.hash='#read/templates/'+slug+(section?'/'+section:'')
      assert.equal(context.openReader('templates',slug,section),true)
    },
    leave(){context.resetReader();location.hash='#home'},
    activate(){const e=new Event('click',{cancelable:true});skip.dispatchEvent(e);return e.defaultPrevented}
  }
}

test('the reader skip link precedes the header and is hidden off reader routes',()=>{
  assert.match(read('preview.mjs'),/<body><a class="readerSkip" href="#reader-title">跳转到正文<\/a><header>/)
  assert.match(read('reader.css'),/body:not\(\.reading\) \.readerSkip\s*\{display:none/)
})

test('the skip link focuses and scrolls to the article heading without changing a deep-link route, even while loading',()=>{
  const r=reader()
  r.open('one','section')
  assert.equal(r.classes.has('reading'),true)
  assert.match(r.state.markup,/<h1 id="reader-title" tabindex="-1">one<\/h1>/)
  assert.equal(r.activate(),true)
  assert.equal(r.state.focus,r.headings[0])
  assert.deepEqual(r.state.scrolls,[[r.headings[0],'start']])
  assert.equal(r.location.hash,'#read/templates/one/section')
})

test('navigation updates the skip destination and the old reader handler is removed on exit',()=>{
  const r=reader()
  r.open('one')
  r.activate()
  r.open('two')
  assert.equal(r.state.focus,r.body)
  assert.equal(r.state.bodyFocuses,2)
  assert.equal(r.bodyAttrs.has('tabindex'),false)
  assert.equal(r.activate(),true)
  assert.equal(r.state.focus,r.headings[1])
  assert.deepEqual(r.state.scrolls,[[r.headings[0],'start'],[r.headings[1],'start']])
  assert.equal(r.location.hash,'#read/templates/two')
  r.leave()
  assert.equal(r.classes.has('reading'),false)
  assert.equal(r.state.bodyFocuses,2)
  assert.equal(r.activate(),false)
  assert.equal(r.state.scrolls.length,2)
  assert.equal(r.location.hash,'#home')
})

test('a skip activation while loading supersedes the pending section scroll, but ordinary deep links still work',async()=>{
  const r=reader()
  r.open('one','first-section')
  r.activate()
  await r.load(0)
  assert.deepEqual(r.loadedSections,[''])
  assert.equal(r.location.hash,'#read/templates/one/first-section')
  r.open('two','second-section')
  await r.load(1)
  assert.deepEqual(r.loadedSections,['','second-section'])
})
