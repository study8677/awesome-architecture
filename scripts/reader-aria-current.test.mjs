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

function createLink(){
  const attrs=new Map()
  const classes=new Set()
  const link={
    href:'',
    dataset:{},
    textContent:'',
    title:'',
    classList:{
      toggle:(name,on)=>on?classes.add(name):classes.delete(name),
      contains:name=>classes.has(name)
    },
    setAttribute:(name,value)=>attrs.set(name,value),
    removeAttribute:name=>attrs.delete(name),
    getAttribute:name=>attrs.has(name)?attrs.get(name):null,
    toHTML:()=>{
      const cls=classes.size?` class="${Array.from(classes).join(' ')}"`:''
      const aria=Array.from(attrs,([k,v])=>` ${k}="${v}"`).join('')
      return `<a href="${link.href}"${cls}${aria}>${link.textContent}</a>`
    }
  }
  return link
}

test('TOC links keep exactly one aria-current="location" matching .here across load, scroll, end, and drawer',()=>{
  const tops=[80,320,640]
  const headings=[
    {id:'sec-1',textContent:'一、概述',getBoundingClientRect:()=>({top:tops[0]})},
    {id:'sec-2',textContent:'二、架构',getBoundingClientRect:()=>({top:tops[1]})},
    {id:'sec-3',textContent:'三、演进',getBoundingClientRect:()=>({top:tops[2]})}
  ]
  const links=[]
  const toc={
    children:links,
    append:el=>links.push(el),
    get outerHTML(){return `<div class="toc">${links.map(l=>l.toHTML()).join('')}</div>`}
  }
  const bar={style:{width:''}}
  const dialog={
    innerHTML:'',
    classList:stub,
    setAttribute:()=>{},
    showModal:()=>{},
    close:()=>{}
  }
  const shelf={innerHTML:'<a href="/templates/demo" aria-current="page">Demo</a>'}
  let onScroll,onClick
  const context=vm.createContext({
    $:selector=>selector==='.toc'?toc:selector==='.readProgress'?bar:selector==='.shelf'?shelf:stub,
    $$:selector=>selector==='.story h2'?headings:[],
    icon:()=>'',
    dialog,
    window:{addEventListener:(type,handler)=>{if(type==='scroll')onScroll=handler},scrollTo:()=>{}},
    localStorage:stub,
    sessionStorage:stub,
    URL,
    scrollY:0,
    innerHeight:500,
    document:{
      querySelector:()=>stub,
      createElement:tag=>tag==='a'?createLink():stub,
      documentElement:{scrollHeight:2000,dataset:{}},
      head:stub,
      getElementById:()=>null,
      addEventListener:(type,handler)=>{if(type==='click')onClick=handler}
    },
    location:{hash:''},
    history:{replaceState:()=>{}}
  })
  vm.runInContext(source,context)
  context.fillReader({body:''},'/templates/demo','',undefined)

  assert.equal(links.length,3)

  const expectActive=(expectedIndex,label)=>{
    const hereIndices=links.flatMap((l,i)=>l.classList.contains('here')?[i]:[])
    const currentIndices=links.flatMap((l,i)=>l.getAttribute('aria-current')==='location'?[i]:[])
    assert.deepEqual(hereIndices,[expectedIndex],`${label}: .here`)
    assert.deepEqual(currentIndices,[expectedIndex],`${label}: aria-current="location"`)
  }

  // Initial load: heading 0 is below 135px threshold
  expectActive(0,'initial load')

  // Scroll so heading 1 is active (headings 0 and 1 are above 135px)
  context.scrollY=220
  tops[0]=-140;tops[1]=100;tops[2]=420
  onScroll()
  expectActive(1,'scrolled to heading 2')

  // Scroll so heading 2 is active
  context.scrollY=540
  tops[0]=-460;tops[1]=-220;tops[2]=100
  onScroll()
  expectActive(2,'scrolled to heading 3')

  // Scroll back up to heading 0
  context.scrollY=0
  tops[0]=80;tops[1]=320;tops[2]=640
  onScroll()
  expectActive(0,'scrolled back to heading 1')

  // Reaching end of article activates last heading even if its top is >= 135px
  context.scrollY=1500
  tops[0]=200;tops[1]=400;tops[2]=600
  onScroll()
  expectActive(2,'reached end of article')

  // Mobile outline drawer carries aria-current="location" on active section link
  onClick({
    target:{closest:()=>({dataset:{reader:'outline'}})},
    preventDefault:()=>{}
  })
  assert.equal((dialog.innerHTML.match(/aria-current="location"/g)||[]).length,1)
  assert.match(dialog.innerHTML,/href="#read\/templates\/demo\/sec-3"[^>]*aria-current="location"/)

  // Mobile shelf drawer preserves aria-current="page"
  onClick({
    target:{closest:()=>({dataset:{reader:'shelf'}})},
    preventDefault:()=>{}
  })
  assert.match(dialog.innerHTML,/aria-current="page"/)
  assert.doesNotMatch(dialog.innerHTML,/aria-current="location"/)
})
