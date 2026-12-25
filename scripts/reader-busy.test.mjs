import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const stub=new Proxy(function(){},{
  get:(_,key)=>key===Symbol.toPrimitive?()=>0:key===Symbol.iterator?[][key].bind([]):stub,
  set:()=>true,
  apply:()=>stub
})
const source=fs.readFileSync(new URL('../.preview-v2/reader.js',import.meta.url),'utf8')
const settle=()=>new Promise(resolve=>setImmediate(resolve))

function reader(headings=[],elementsById={}){
  const clickListeners=new Set()
  const requests=[]
  let story,mainHtml='',shelfHtml='',tocLinks=[],outlineButton,activeHeadings=[]
  const dialogState={open:0,closed:0,label:'',html:'',sheet:false}
  const dialog={
    classList:{
      add:name=>{if(name==='sheet')dialogState.sheet=true},
      remove:name=>{if(name==='sheet')dialogState.sheet=false}
    },
    setAttribute:(name,value)=>{if(name==='aria-label')dialogState.label=value},
    get innerHTML(){return dialogState.html},
    set innerHTML(value){dialogState.html=value},
    showModal:()=>{dialogState.open++},
    close:()=>{dialogState.closed++}
  }
  const toc={
    get children(){return tocLinks},
    append:el=>tocLinks.push(el),
    get outerHTML(){return `<div class="toc">${tocLinks.map(l=>`<a href="${l.href}">${l.textContent}</a>`).join('')}</div>`}
  }
  const newStory=()=>{
    const state={busy:'true',html:'',filled:false}
    return {state,node:new Proxy({
      setAttribute:(name,value)=>{if(name==='aria-busy')state.busy=value},
      replaceChildren:()=>state.filled=true,
      querySelectorAll:()=>[]
    },{
      get:(target,key)=>key in target?target[key]:stub,
      set:(_,key,value)=>{if(key==='innerHTML')state.html=value;return true}
    })}
  }
  const main={
    className:'',
    get innerHTML(){return mainHtml},
    set innerHTML(value){
      mainHtml=value
      const shelfMatch=value.match(/<aside class="shelf">([\s\S]*?)<\/aside>/)
      shelfHtml=shelfMatch?shelfMatch[1]:''
      const outlineMatch=value.match(/<button data-reader="outline"([^>]*)>/)
      outlineButton={dataset:{reader:'outline'},disabled:Boolean(outlineMatch&&/\bdisabled\b/.test(outlineMatch[1]))}
      tocLinks=[]
    }
  }
  const shelf={get innerHTML(){return shelfHtml}}
  const list=['one','two'].map(slug=>({link:'/templates/'+slug,name:slug,cat:'demo'}))
  const context=vm.createContext({
    $:selector=>selector==='.story'?story.node:selector==='main'?main:selector==='.shelf'?shelf:selector==='.toc'?toc:selector==='[data-reader="outline"]'?outlineButton:stub,
    $$:selector=>selector==='.story h2'?activeHeadings:[],
    icon:()=>'',dialog,window:stub,
    localStorage:stub,sessionStorage:stub,URL,AbortController,scrollY:0,innerHeight:0,
    console:{error:()=>{}},contentDB:null,siteRoot:new URL('https://example.test/'),
    lessons:[],groups:[],subjects:[],cases:[],scenes:[],glyphs:[],templates:list,
    categories:{all:'all',demo:'demo'},catalog:{topics:[],supplements:[]},page:'',
    frame:()=>{},doc:link=>link,original:link=>'https://example.test/original'+link,sceneUrl:()=>'',
    fetch:(url,{signal})=>new Promise((resolve,reject)=>requests.push({url:String(url),signal,resolve,reject})),
    document:{title:'',body:{classList:stub},documentElement:stub,head:stub,
      addEventListener:(type,handler,options)=>{
        if(type!=='click')return
        const signal=options?.signal
        if(signal?.aborted)return
        clickListeners.add(handler)
        signal?.addEventListener('abort',()=>clickListeners.delete(handler),{once:true})
      },
      querySelector:()=>stub,querySelectorAll:()=>[],createElement:tag=>tag==='a'?{href:'',dataset:{},textContent:'',title:'',classList:stub,setAttribute:()=>{},removeAttribute:()=>{}}:stub,
      getElementById:id=>elementsById[id]??null}
  })
  vm.runInContext(source,context)
  const click=el=>{
    let prevented=false
    const event={target:{closest:()=>el},preventDefault:()=>{prevented=true}}
    for(const listener of [...clickListeners])listener(event)
    return prevented
  }
  return {
    requests,
    dialogState,
    get mainHtml(){return mainHtml},
    get outlineButton(){return outlineButton},
    open(slug,articleHeadings=headings,section=''){
      const {state,node}=newStory()
      context.resetReader()
      story={node}
      activeHeadings=articleHeadings
      assert.equal(context.openReader('templates',slug,section),true)
      return state
    },
    leave:()=>context.resetReader(),
    clickShelf:()=>click({dataset:{reader:'shelf'},disabled:false}),
    clickOutline:()=>click(outlineButton)
  }
}
const article={ok:true,json:()=>({body:'',tests:[],verdict:''})}
const sampleHeadings=[{id:'overview',textContent:'一、概述',getBoundingClientRect:()=>({top:0})}]

for(const [name,fail] of [
  ['a network error',request=>request.reject(new Error('offline'))],
  ['a missing article',request=>request.resolve({ok:false})]
])test(`${name} shows the original-page link and clears the busy state`,async()=>{
  const r=reader(),story=r.open('one')
  assert.equal(story.busy,'true')
  fail(r.requests[0])
  await settle()
  assert.match(story.html,/href="https:\/\/example\.test\/original\/templates\/one"/)
  assert.equal(story.busy,'false')
})

test('a loaded article fills the story and clears the busy state',async()=>{
  const r=reader(),story=r.open('one')
  r.requests[0].resolve(article)
  await settle()
  assert.deepEqual(story,{busy:'false',html:'',filled:true})
})

for(const [name,finish] of [
  ['fails',request=>request.reject(new Error('aborted'))],
  ['succeeds',request=>request.resolve(article)]
])test(`an older aborted request that ${name} leaves the newer article alone`,async()=>{
  const r=reader()
  r.open('one')
  const newer=r.open('two')
  assert.equal(r.requests[0].signal.aborted,true)
  finish(r.requests[0])
  await settle()
  assert.deepEqual(newer,{busy:'true',html:'',filled:false})
  r.requests[1].resolve(article)
  await settle()
  assert.deepEqual(newer,{busy:'false',html:'',filled:true})
})

test('shelf navigation works while loading and after failure while outline stays disabled',async()=>{
  for(const [name,finish] of [
    ['pending',null],
    ['network error',request=>request.reject(new Error('offline'))],
    ['missing article',request=>request.resolve({ok:false})]
  ]){
    const r=reader(sampleHeadings)
    const story=r.open('one')
    assert.match(r.mainHtml,/<button data-reader="outline" disabled>/)
    assert.equal(r.outlineButton.disabled,true,name)
    if(finish){
      finish(r.requests[0])
      await settle()
      assert.match(story.html,/href="https:\/\/example\.test\/original\/templates\/one"/,name)
      assert.equal(story.busy,'false',name)
    }
    assert.equal(r.clickOutline(),false,`${name}: outline click`)
    assert.equal(r.dialogState.open,0,`${name}: outline drawer stays closed`)
    assert.equal(r.clickShelf(),true,`${name}: shelf click`)
    assert.equal(r.dialogState.open,1,`${name}: shelf drawer opens once`)
    assert.equal(r.dialogState.sheet,true,name)
    assert.equal(r.dialogState.label,'同类文章',name)
    assert.match(r.dialogState.html,/aria-current="page"/,name)
    assert.equal(r.outlineButton.disabled,true,`${name}: outline remains disabled`)
  }
})

test('outline is enabled only after a successful load with headings and shelf opens once',async()=>{
  const withHeadings=reader(sampleHeadings)
  withHeadings.open('one')
  assert.equal(withHeadings.outlineButton.disabled,true)
  withHeadings.requests[0].resolve(article)
  await settle()
  assert.equal(withHeadings.outlineButton.disabled,false)
  assert.equal(withHeadings.clickOutline(),true)
  assert.equal(withHeadings.dialogState.open,1)
  assert.equal(withHeadings.dialogState.label,'本页目录')
  assert.match(withHeadings.dialogState.html,/href="#read\/templates\/one\/overview"/)
  assert.equal(withHeadings.clickShelf(),true)
  assert.equal(withHeadings.dialogState.open,2)
  assert.equal(withHeadings.dialogState.label,'同类文章')

  const withoutHeadings=reader([])
  withoutHeadings.open('one')
  withoutHeadings.requests[0].resolve(article)
  await settle()
  assert.equal(withoutHeadings.outlineButton.disabled,true)
  assert.equal(withoutHeadings.clickOutline(),false)
  assert.equal(withoutHeadings.dialogState.open,0)
  assert.equal(withoutHeadings.clickShelf(),true)
  assert.equal(withoutHeadings.dialogState.open,1)
})

test('navigating away from a pending request removes old controls and keeps the new route usable',async()=>{
  const r=reader(sampleHeadings)
  r.open('one')
  r.leave()
  assert.equal(r.requests[0].signal.aborted,true)
  assert.equal(r.clickShelf(),false)
  assert.equal(r.dialogState.open,0)

  const r2=reader(sampleHeadings)
  r2.open('one')
  const newer=r2.open('two')
  assert.equal(r2.requests[0].signal.aborted,true)
  assert.equal(r2.clickShelf(),true)
  assert.equal(r2.dialogState.open,1)
  assert.match(r2.dialogState.html,/href="\/templates\/two" aria-current="page"/)
  assert.equal(r2.outlineButton.disabled,true)
  r2.requests[0].resolve(article)
  await settle()
  assert.equal(newer.busy,'true')
  assert.equal(r2.outlineButton.disabled,true)
  assert.equal(r2.clickOutline(),false)
  assert.equal(r2.dialogState.open,1)
})

test('a truncated section fragment keeps the article visible, clears busy state, and initializes navigation',async()=>{
  const scrolled=[]
  const r=reader(sampleHeadings,{overview:{scrollIntoView:opts=>scrolled.push(opts)}})
  const story=r.open('one',sampleHeadings,'%E4%B8')
  r.requests[0].resolve(article)
  await settle()
  assert.deepEqual(story,{busy:'false',html:'',filled:true})
  assert.deepEqual(scrolled,[])
  assert.equal(r.outlineButton.disabled,false)
  assert.equal(r.clickOutline(),true)
  assert.equal(r.dialogState.open,1)
})

test('valid encoded heading jumps scroll to the target heading and unknown headings leave navigation intact',async()=>{
  const scrolled=[]
  const target={scrollIntoView:opts=>scrolled.push(opts?.block)}
  const headings=[{id:'中',textContent:'一、中',getBoundingClientRect:()=>({top:80})}]
  const r=reader(headings,{'中':target})

  const valid=r.open('one',headings,'%E4%B8%AD')
  r.requests[0].resolve(article)
  await settle()
  assert.deepEqual(valid,{busy:'false',html:'',filled:true})
  assert.deepEqual(scrolled,['start'])

  const unknown=r.open('two',headings,'missing-section')
  r.requests[1].resolve(article)
  await settle()
  assert.deepEqual(unknown,{busy:'false',html:'',filled:true})
  assert.equal(scrolled.length,1)
})

test('genuine fetch failure with a malformed section fragment still shows the fallback link',async()=>{
  const r=reader(),story=r.open('one',sampleHeadings,'%E4%B8')
  r.requests[0].reject(new Error('offline'))
  await settle()
  assert.match(story.html,/href="https:\/\/example\.test\/original\/templates\/one"/)
  assert.equal(story.busy,'false')
})
