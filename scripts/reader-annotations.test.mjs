import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const source=fs.readFileSync(new URL('../.preview-v2/reader.js',import.meta.url),'utf8')

function page({stored=null,readable=true,writable=true}={}){
  const state={stored,loads:0,reloads:0}
  const button={on:false,attributes:{},textContent:'',dataset:{},classList:{add:()=>button.on=true},
    setAttribute:(name,value)=>button.attributes[name]=value}
  const fail=()=>{throw new Error('storage is blocked')}
  const elements={}
  const context=vm.createContext({
    URL,
    $:selector=>selector==='.comments__annotate'?button:null,
    localStorage:{
      getItem:()=>readable?state.stored:fail(),
      setItem:(_,value)=>writable?state.stored=value:fail(),
      removeItem:()=>writable?state.stored=null:fail()
    },
    location:{reload:()=>state.reloads++},
    document:{
      getElementById:id=>elements[id]??null,
      createElement:()=>({}),
      head:{appendChild:el=>{elements[el.id]=el;state.loads++}}
    }
  })
  vm.runInContext(source,context)
  return {
    state,button,
    toggle:()=>context.toggleAnnotations('https://example.test/'),
    markup:()=>context.commentsMarkup()
  }
}

for(const [name,storage] of Object.entries({
  'storage works':{},
  'storage refuses writes':{writable:false},
  'storage is blocked':{readable:false,writable:false}
})){
  test(`annotations turn on once and the next click turns them off when ${name}`,()=>{
    const p=page(storage)
    assert.match(p.markup(),/aria-pressed="false"/)

    p.toggle()
    assert.equal(p.button.on,true)
    assert.equal(p.button.attributes['aria-pressed'],'true')
    assert.deepEqual([p.state.loads,p.state.reloads],[1,0])
    // The next article is rendered in the same page, with the script still loaded.
    assert.match(p.markup(),/aria-pressed="true"/)

    p.toggle()
    assert.deepEqual([p.state.loads,p.state.reloads],[1,1])
    assert.equal(p.state.stored,null)
  })
}

test('annotations are off by default and a stored choice survives a reload',()=>{
  assert.match(page().markup(),/aria-pressed="false"/)
  const p=page()
  p.toggle()
  assert.equal(p.state.stored,'1')
  assert.match(page({stored:p.state.stored}).markup(),/aria-pressed="true"/)
})
