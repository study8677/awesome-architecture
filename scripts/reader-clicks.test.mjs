import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

// Any property or call on the stub yields the stub, enough to run fillReader without a DOM.
const stub=new Proxy(function(){},{
  get:(_,key)=>key===Symbol.toPrimitive?()=>0:key===Symbol.iterator?[][key].bind([]):stub,
  set:()=>true,
  apply:()=>stub
})

test('modified clicks keep native navigation on TOC links only',()=>{
  let onClick,replaced=0
  const context=vm.createContext({
    $:()=>stub,$$:()=>[],icon:()=>'',dialog:stub,window:stub,localStorage:stub,sessionStorage:stub,URL,scrollY:0,innerHeight:0,catalog:{alternates:{}},
    document:{querySelector:()=>stub,querySelectorAll:()=>[],createElement:()=>stub,documentElement:stub,head:stub,
      getElementById:()=>null,addEventListener:(_,handler)=>onClick=handler},
    location:{hash:''},history:{replaceState:()=>replaced++}
  })
  vm.runInContext(fs.readFileSync(new URL('../.preview-v2/reader.js',import.meta.url),'utf8'),context)
  context.fillReader({body:''},'/templates/demo/README','',undefined)

  const click=(modifiers,inToc=true)=>{
    let prevented=false
    const link={dataset:{jump:'第二节'},closest:selector=>inToc&&selector==='.toc'?{}:null}
    onClick({...modifiers,target:{closest:()=>link},preventDefault:()=>prevented=true})
    return prevented
  }
  for(const key of ['ctrlKey','metaKey','shiftKey'])assert.equal(click({[key]:true}),false,key)
  assert.equal(replaced,0)
  assert.equal(click({}),true)
  assert.equal(replaced,1)
  // Diagram index links also carry data-jump but sit outside the TOC.
  for(const key of ['ctrlKey','metaKey','shiftKey'])assert.equal(click({[key]:true},false),true,key)
  assert.equal(replaced,4)
})
