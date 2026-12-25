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
const icon=name=>'icon:'+name

function reader(codes=['code']){
  let now=0,nextId=1
  const timers=new Map()
  const setTimeout=(fn,ms)=>{const id=nextId++;timers.set(id,{fn,at:now+ms});return id}
  const clearTimeout=id=>{timers.delete(id)}
  const advance=ms=>{
    now+=ms
    let fired=true
    while(fired){
      fired=false
      for(const [id,timer] of [...timers].sort((a,b)=>a[1].at-b[1].at)){
        if(timer.at<=now){timers.delete(id);timer.fn();fired=true}
      }
    }
  }
  const statusNodes=[]
  const createEl=tag=>{
    if(tag==='template')return {content:{querySelector:()=>body}}
    const attrs=new Map()
    const el={
      tag,className:'',textContent:'',
      setAttribute:(k,v)=>attrs.set(k,v),
      getAttribute:k=>attrs.has(k)?attrs.get(k):null
    }
    statusNodes.push(el)
    return el
  }
  const state={clipboardWorks:true,writes:[],deferred:false,pending:[]}
  const clipboard={writeText:text=>{
    state.writes.push(text)
    if(state.deferred)return new Promise((resolve,reject)=>state.pending.push({resolve,reject}))
    return state.clipboardWorks?Promise.resolve():Promise.reject(new Error('denied'))
  }}
  const buttons=codes.map(code=>{
    const attrs=new Map()
    const btn={
      title:'',_html:'',_text:'',
      parentNode:{querySelector:()=>({textContent:code})},
      setAttribute:(k,v)=>attrs.set(k,v),
      getAttribute:k=>attrs.has(k)?attrs.get(k):null
    }
    Object.defineProperty(btn,'innerHTML',{get(){return this._html},set(v){this._html=v;this._text=v}})
    Object.defineProperty(btn,'textContent',{get(){return this._text},set(v){this._text=v;this._html=v}})
    return btn
  })
  const appended=[]
  const body={childNodes:[],textContent:'',append:el=>appended.push(el),querySelectorAll:selector=>selector==='button.copy'?buttons:[]}
  const story={replaceChildren(){},setAttribute(){},querySelectorAll:()=>[]}
  const document={
    documentElement:{dataset:{}},head:{appendChild(){}},
    addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],
    createElement:createEl
  }
  const context=vm.createContext({
    $:selector=>selector==='.story'?story:['.comments .giscus','.comments__annotate'].includes(selector)?null:stub,
    $$:()=>[],icon,dialog:stub,window:stub,
    localStorage:stub,sessionStorage:stub,URL,AbortController,scrollY:0,innerHeight:0,
    console:{error:()=>{}},navigator:{clipboard},setTimeout,clearTimeout,catalog:{alternates:{}},
    document,location:{hash:''},history:{replaceState:()=>{}}
  })
  vm.runInContext(source,context)
  context.fillReader({body:'',tests:[],verdict:''},'/templates/demo/README','',undefined)
  return {buttons,state,advance,status:appended[0]||null}
}

test('copy feedback: a successful copy shows the check and resets after 1800ms',async()=>{
  const r=reader()
  assert.equal(r.buttons[0].getAttribute('aria-label'),'复制代码')
  assert.equal(r.status?.getAttribute('role'),'status')
  assert.equal(r.status?.getAttribute('aria-live'),'polite')
  assert.equal(r.status?.getAttribute('aria-atomic'),'true')
  assert.equal(r.status?.className,'srOnly')
  await r.buttons[0].onclick()
  assert.equal(r.buttons[0].innerHTML,'icon:check')
  assert.equal(r.buttons[0].getAttribute('aria-label'),'复制代码')
  assert.equal(r.status.textContent,'已复制代码')
  r.advance(1799)
  assert.equal(r.buttons[0].innerHTML,'icon:check')
  assert.equal(r.status.textContent,'已复制代码')
  r.advance(1)
  assert.equal(r.buttons[0].innerHTML,'icon:clipboard-list')
  assert.equal(r.status.textContent,'')
})

test('copy feedback: a failed copy shows the manual notice and resets after 1800ms',async()=>{
  const r=reader()
  r.state.clipboardWorks=false
  await r.buttons[0].onclick()
  assert.equal(r.buttons[0].textContent,'请手动复制')
  assert.equal(r.buttons[0].getAttribute('aria-label'),'复制代码')
  assert.equal(r.status.textContent,'复制失败，请手动复制')
  r.advance(1799)
  assert.equal(r.buttons[0].innerHTML,'请手动复制')
  assert.equal(r.status.textContent,'复制失败，请手动复制')
  r.advance(1)
  assert.equal(r.buttons[0].innerHTML,'icon:clipboard-list')
  assert.equal(r.status.textContent,'')
})

test('copy feedback: a success followed by a failure keeps the manual notice for its own interval',async()=>{
  const r=reader()
  await r.buttons[0].onclick()
  assert.equal(r.buttons[0].innerHTML,'icon:check')
  assert.equal(r.status.textContent,'已复制代码')
  r.advance(1000)
  r.state.clipboardWorks=false
  await r.buttons[0].onclick()
  assert.equal(r.buttons[0].textContent,'请手动复制')
  assert.equal(r.status.textContent,'复制失败，请手动复制')
  r.advance(800)
  assert.equal(r.buttons[0].textContent,'请手动复制')
  assert.equal(r.status.textContent,'复制失败，请手动复制')
  r.advance(999)
  assert.equal(r.buttons[0].textContent,'请手动复制')
  assert.equal(r.status.textContent,'复制失败，请手动复制')
  r.advance(1)
  assert.equal(r.buttons[0].innerHTML,'icon:clipboard-list')
  assert.equal(r.status.textContent,'')
})

test('copy feedback: rapid repeats keep the latest feedback until its own timeout',async()=>{
  const r=reader()
  await r.buttons[0].onclick()
  r.advance(1000)
  await r.buttons[0].onclick()
  r.advance(800)
  assert.equal(r.buttons[0].innerHTML,'icon:check')
  assert.equal(r.status.textContent,'已复制代码')
  r.advance(999)
  assert.equal(r.buttons[0].innerHTML,'icon:check')
  assert.equal(r.status.textContent,'已复制代码')
  r.advance(1)
  assert.equal(r.buttons[0].innerHTML,'icon:clipboard-list')
  assert.equal(r.status.textContent,'')
})

test('copy feedback: one button does not reset another button status',async()=>{
  const r=reader(['first','second'])
  await r.buttons[0].onclick()
  assert.equal(r.status.textContent,'已复制代码')
  r.advance(1000)
  r.state.clipboardWorks=false
  await r.buttons[1].onclick()
  assert.equal(r.buttons[0].innerHTML,'icon:check')
  assert.equal(r.buttons[1].textContent,'请手动复制')
  assert.equal(r.status.textContent,'复制失败，请手动复制')
  r.advance(800)
  assert.equal(r.buttons[0].innerHTML,'icon:clipboard-list')
  assert.equal(r.buttons[1].textContent,'请手动复制')
  assert.equal(r.status.textContent,'复制失败，请手动复制')
  r.advance(1000)
  assert.equal(r.buttons[1].innerHTML,'icon:clipboard-list')
  assert.equal(r.status.textContent,'')
})

test('copy feedback: slower earlier button promise does not overwrite a newer announcement',async()=>{
  const r=reader(['first','second'])
  r.state.deferred=true
  const first=r.buttons[0].onclick()
  const second=r.buttons[1].onclick()
  r.state.pending[1].reject(new Error('denied'))
  await second
  assert.equal(r.status.textContent,'复制失败，请手动复制')
  r.state.pending[0].resolve()
  await first
  assert.equal(r.buttons[0].innerHTML,'icon:check')
  assert.equal(r.status.textContent,'复制失败，请手动复制')
})
