import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

// Any property or call on the stub yields the stub, enough to run app.js without a DOM.
const stub=new Proxy(function(){},{
  get:(_,key)=>key===Symbol.toPrimitive?()=>0:key===Symbol.iterator?[][key].bind([]):stub,
  set:()=>true,
  apply:()=>stub
})

test('Enter opens the first search result only once IME composition has ended',()=>{
  const handlers={},clicks=[]
  const first={click:()=>clicks.push('first')}
  const context=vm.createContext({
    catalog:{templates:[],cases:[],groups:[]},scenes:[],icons:{},readerLink:()=>null,resetReader:()=>{},openReader:()=>true,
    matchMedia:()=>({matches:false,addEventListener(){}}),ResizeObserver:function(){return stub},localStorage:stub,sessionStorage:stub,URL,
    location:{protocol:'https:',href:'https://example.com/',hash:'#read'},history:stub,window:{addEventListener:()=>{}},
    document:{querySelector:s=>s==='.results a'?first:stub,querySelectorAll:()=>[],documentElement:{dataset:{}},
      addEventListener:(type,handler)=>handlers[type]=handler}
  })
  vm.runInContext(fs.readFileSync(new URL('../.preview-v2/app.js',import.meta.url),'utf8'),context)
  const enter=extra=>handlers.keydown({key:'Enter',keyCode:13,isComposing:false,target:{id:'query'},...extra})

  enter({isComposing:true,keyCode:229})
  enter({keyCode:229})
  assert.deepEqual(clicks,[])
  enter({})
  assert.deepEqual(clicks,['first'])
  enter({target:{id:'filter'}})
  assert.deepEqual(clicks,['first'])
})
