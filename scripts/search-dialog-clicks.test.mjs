import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const stub=new Proxy(function(){},{
  get:(_,key)=>key===Symbol.toPrimitive?()=>0:key===Symbol.iterator?[][key].bind([]):stub,
  set:()=>true,
  apply:()=>stub
})

test('search dialog stays open on modified or non-primary link clicks and closes on ordinary click or backdrop click',()=>{
  let onClick,closes=0
  const dialog={open:true,close:()=>{closes++},closest:()=>null}
  const context=vm.createContext({
    catalog:{
      templates:Array.from({length:20},(_,i)=>({name:`t${i}`,link:`/t${i}`,desc:'a · b'})),
      cases:[],
      groups:[[],[],[],[],[],[]]
    },
    scenes:[{stages:[{focus:'queue',keys:['queue']},{focus:'queue',keys:['queue']}]}],
    icons:{box:''},
    location:{protocol:'https:',href:'https://example.com/',hash:''},
    URL,
    matchMedia:()=>({matches:false,addEventListener:()=>{}}),
    localStorage:stub,
    ResizeObserver:class{observe(){}disconnect(){}},
    readerLink:()=>'',
    resetReader:()=>{},
    openReader:()=>false,
    mountComments:()=>{},
    setCanonicalMetadata:()=>{},
    syncCommentsTheme:()=>{},
    toggleAnnotations:()=>{},
    window:{addEventListener:()=>{},scrollTo:()=>{}},
    document:{
      documentElement:{dataset:{}},
      querySelector:s=>s==='dialog'?dialog:s==='#board'?null:stub,
      querySelectorAll:()=>[],
      addEventListener:(event,handler)=>{if(event==='click')onClick=handler}
    }
  })
  vm.runInContext(fs.readFileSync(new URL('../.preview-v2/app.js',import.meta.url),'utf8'),context)
  closes=0

  const clickLink=(eventInit={})=>{
    const link={tagName:'A',dataset:{},closest:()=>null}
    onClick({button:0,...eventInit,target:{closest:()=>link}})
  }

  for(const mod of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1},{button:2}]){
    clickLink(mod)
  }
  assert.equal(closes,0,'modified or non-primary click should keep search dialog open')

  // Ordinary primary click on link closes the dialog.
  clickLink({button:0})
  assert.equal(closes,1,'ordinary primary click should close search dialog')

  // Clicking the dialog backdrop still closes it.
  onClick({button:0,target:dialog})
  assert.equal(closes,2,'backdrop click should close search dialog')
})
