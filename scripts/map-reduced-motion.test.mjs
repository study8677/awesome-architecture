import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const scenarios=fs.readFileSync(new URL('../.preview-v2/scenarios.js',import.meta.url),'utf8')
const app=fs.readFileSync(new URL('../.preview-v2/app.js',import.meta.url),'utf8')
const REDUCED='(prefers-reduced-motion: reduce)'

function element(extra={}){
  const attrs=new Map()
  const classes=new Set()
  return {
    innerHTML:'',
    style:{},
    dataset:{},
    offsetWidth:120,
    offsetHeight:40,
    classList:{
      add:name=>classes.add(name),
      remove:name=>classes.delete(name),
      toggle:(name,on)=>on===undefined?(classes.has(name)?(classes.delete(name),false):(classes.add(name),true)):on?(classes.add(name),true):(classes.delete(name),false),
      contains:name=>classes.has(name)
    },
    setAttribute:(name,value)=>attrs.set(name,String(value)),
    getAttribute:name=>attrs.has(name)?attrs.get(name):null,
    removeAttribute:name=>attrs.delete(name),
    append(){},
    focus(){},
    closest(){return null},
    showModal(){},
    close(){},
    ...extra
  }
}

function setup({reduced=false}={}){
  const media=new Map()
  const matchMedia=query=>{
    if(!media.has(query))media.set(query,{
      matches:query===REDUCED?reduced:false,
      handlers:[],
      addEventListener(type,handler){if(type==='change')this.handlers.push(handler)}
    })
    return media.get(query)
  }

  const listeners={}
  const dialog=element()
  const graph=element({clientWidth:900,clientHeight:420})
  const wires=element()
  const pause=element({dataset:{do:'pause'}})
  const board=element()
  let boardWrites=0
  let boardHTML=''
  Object.defineProperty(board,'innerHTML',{
    get:()=>boardHTML,
    set:value=>{boardHTML=value;boardWrites++}
  })

  const elements={
    header:element(),
    footer:element(),
    dialog,
    main:element(),
    '#board':board,
    '.graph':graph,
    '.wires':wires,
    '.note':element(),
    '#inspector':element(),
    '[data-do="pause"]':pause
  }
  const $=selector=>elements[selector]||(elements[selector]=element())

  const document={
    documentElement:{dataset:{}},
    title:'',
    activeElement:null,
    querySelector:$,
    querySelectorAll:()=>[],
    addEventListener:(type,handler)=>{listeners[type]=handler}
  }
  const window={addEventListener(){},scrollTo(){}}
  const location={protocol:'https:',href:'https://example.test/awesome-architecture/',hash:'#case/0/1/queue'}
  const groups=[Array.from({length:30},(_,i)=>({link:'/tutorial/'+i,text:'T'+i}))]
  const catalog={groups,templates:[],cases:Array.from({length:6},(_,i)=>({link:'/cases/'+i})),topics:[],supplements:[]}

  class ResizeObserver{
    constructor(callback){this.callback=callback}
    observe(){}
    disconnect(){}
  }

  const context=vm.createContext({
    catalog,
    icons:new Proxy({},{get:(_,key)=>String(key)}),
    matchMedia,
    localStorage:{getItem:()=>null,setItem(){}},
    sessionStorage:{getItem:()=>null,setItem(){}},
    document,
    window,
    history:{replaceState(){}},
    location,
    ResizeObserver,
    URL,
    resetReader(){},
    openReader(){return false},
    readerLink(){return ''},
    mountComments(){},
    setCanonicalMetadata(){},
    syncCommentsTheme(){},
    commentsMarkup(){return ''},
    englishHref(){return '/en/'},
    GISCUS_RETURN_KEY:'giscus-return'
  })

  vm.runInContext(scenarios,context)
  const scenes=vm.runInContext('scenes',context)
  const keys=scenes[0].stages[1].keys
  const nodeEls=keys.map(key=>element({dataset:{node:key}}))
  document.querySelectorAll=selector=>selector==='.node'||selector==='[data-node]'?nodeEls:[]

  vm.runInContext(app,context)

  const mql=media.get(REDUCED)
  const change=matches=>{
    mql.matches=matches
    mql.handlers.slice().forEach(handler=>handler({matches}))
  }
  const clickPause=()=>listeners.click({target:{tagName:'BUTTON',closest:()=>pause}})

  return {wires,pause,board,nodeEls,document,change,clickPause,boardWrites:()=>boardWrites,boardHTML:()=>boardHTML}
}

test('a reduced-motion change pauses the running map and syncs the playback control',()=>{
  const {wires,pause,nodeEls,document,change,boardWrites,boardHTML}=setup()
  const html=boardHTML()
  const writes=boardWrites()
  const paths=(wires.innerHTML.match(/<path /g)||[]).length
  const pressed=nodeEls.map(node=>node.getAttribute('aria-pressed'))
  const focused=nodeEls[2]
  document.activeElement=focused

  assert.match(wires.innerHTML,/<animateMotion/)
  assert.ok(paths>1)
  assert.ok(pressed.includes('true'))
  assert.match(html,/data-stage="1" aria-pressed="true"/)

  change(true)

  assert.doesNotMatch(wires.innerHTML,/<animateMotion/)
  assert.equal((wires.innerHTML.match(/<path /g)||[]).length,paths,'static connections stay')
  assert.match(pause.innerHTML,/play<\/svg>/)
  assert.doesNotMatch(pause.innerHTML,/pause<\/svg>/)
  assert.equal(pause.getAttribute('aria-label'),'播放数据流')
  assert.equal(boardWrites(),writes,'the board is not rebuilt')
  assert.equal(boardHTML(),html,'selected stage is preserved')
  assert.deepEqual(nodeEls.map(node=>node.getAttribute('aria-pressed')),pressed,'node selection is preserved')
  assert.equal(document.activeElement,focused,'keyboard focus is preserved')

  const redrawn=wires.innerHTML
  change(true)
  assert.equal(wires.innerHTML,redrawn,'an already paused map is left untouched')
})

test('manual playback still works under reduced motion and a manual pause survives preference changes',()=>{
  const {wires,pause,change,clickPause,boardWrites}=setup({reduced:true})

  assert.doesNotMatch(wires.innerHTML,/<animateMotion/)

  clickPause()
  assert.match(wires.innerHTML,/<animateMotion/)
  assert.equal(pause.getAttribute('aria-label'),'暂停数据流')

  change(false)
  assert.match(wires.innerHTML,/<animateMotion/,'clearing the preference does not stop playback')
  assert.equal(pause.getAttribute('aria-label'),'暂停数据流')

  change(true)
  assert.doesNotMatch(wires.innerHTML,/<animateMotion/)
  assert.equal(pause.getAttribute('aria-label'),'播放数据流')

  clickPause()
  assert.match(wires.innerHTML,/<animateMotion/,'manual playback works while reduced motion is active')
  clickPause()
  assert.doesNotMatch(wires.innerHTML,/<animateMotion/)

  const writes=boardWrites()
  change(false)
  change(true)
  assert.doesNotMatch(wires.innerHTML,/<animateMotion/,'a manually paused map is not restarted')
  assert.equal(pause.getAttribute('aria-label'),'播放数据流')
  assert.equal(boardWrites(),writes)
})
