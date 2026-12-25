import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const source=fs.readFileSync(new URL('../.preview-v2/reader.js',import.meta.url),'utf8')
const stub=new Proxy(function(){},{
  get:(_,key)=>key===Symbol.toPrimitive?()=>0:key===Symbol.iterator?[][key].bind([]):stub,
  set:()=>true,
  apply:()=>stub
})

function reader(section=''){
  const state={activeElement:'initial',url:null,scrolls:[],focuses:[]}
  const attrs=new Map()
  const headings=['first-section','第二节','diagram-1','diagram-2'].map(id=>{
    const attributes=new Map()
    attrs.set(id,attributes)
    return {
      id,textContent:id,classList:stub,getBoundingClientRect:()=>({top:0}),
      hasAttribute:name=>attributes.has(name),
      setAttribute:(name,value)=>attributes.set(name,value),
      scrollIntoView:opts=>state.scrolls.push([id,opts.block]),
      focus:opts=>{
        if(!attributes.has('tabindex'))return
        state.activeElement=id
        state.focuses.push([id,opts.preventScroll])
      }
    }
  })
  const links=[]
  const toc={children:links,append:link=>links.push(link)}
  let onClick,onScroll
  const document={
    querySelector:()=>stub,querySelectorAll:()=>[],createElement:()=>stub,documentElement:stub,head:stub,
    getElementById:id=>headings.find(h=>h.id===id),
    addEventListener:(event,fn)=>{if(event==='click')onClick=fn}
  }
  const context=vm.createContext({
    $:selector=>selector==='.toc'?toc:stub,$$:()=>headings,icon:()=>'',dialog:stub,
    window:{addEventListener:(event,fn)=>{if(event==='scroll')onScroll=fn}},
    localStorage:stub,sessionStorage:stub,URL,scrollY:0,innerHeight:800,catalog:{alternates:{}},
    document,location:{hash:''},history:{replaceState:(_,__,url)=>state.url=url}
  })
  vm.runInContext(source,context)
  context.fillReader({body:''},'/templates/demo/README',section,undefined)
  return {
    state,attrs,scroll:()=>onScroll(),
    click(id,options={},within='.toc'){
      const link={dataset:{jump:id},closest:selector=>selector.split(',').includes(within)?toc:null}
      state.activeElement='link:'+id
      let prevented=false
      onClick({...options,target:{closest:()=>link},preventDefault:()=>prevented=true})
      return prevented
    }
  }
}

test('keyboard-generated TOC activation focuses either destination without adding a tab stop',()=>{
  const r=reader()
  for(const id of ['first-section','第二节']){
    assert.equal(r.click(id,{detail:0}),true)
    assert.equal(r.state.url,'#read/templates/demo/'+encodeURIComponent(id))
    assert.deepEqual(r.state.scrolls.at(-1),[id,'start'])
    assert.equal(r.state.activeElement,id)
    assert.equal(r.attrs.get(id).get('tabindex'),'-1')
    assert.deepEqual(r.state.focuses.at(-1),[id,true])
  }
})

test('ordinary pointer and modified TOC clicks preserve their navigation behavior',()=>{
  const r=reader()
  assert.equal(r.click('first-section',{detail:1}),true)
  assert.equal(r.state.activeElement,'link:first-section')
  assert.equal(r.state.url,'#read/templates/demo/first-section')
  assert.deepEqual(r.state.scrolls,[['first-section','start']])
  assert.equal(r.attrs.get('first-section').has('tabindex'),false)
  for(const modifier of ['ctrlKey','metaKey','shiftKey']){
    assert.equal(r.click('第二节',{detail:0,[modifier]:true}),false)
  }
  assert.equal(r.state.url,'#read/templates/demo/first-section')
  assert.equal(r.state.focuses.length,0)
  assert.equal(r.state.scrolls.length,1)
})

test('initial deep links, passive scrolling and non-TOC jumps do not steal focus',()=>{
  const r=reader(encodeURIComponent('第二节'))
  assert.deepEqual(r.state.scrolls,[['第二节','start']])
  assert.equal(r.state.activeElement,'initial')
  assert.equal(r.state.url,null)
  r.scroll()
  assert.equal(r.state.activeElement,'initial')
  assert.equal(r.click('first-section',{detail:0},null),true)
  assert.equal(r.state.activeElement,'link:first-section')
  assert.equal(r.state.focuses.length,0)
})

test('keyboard activation in the diagram index focuses the chosen figure',()=>{
  const r=reader()
  for(const id of ['diagram-1','diagram-2']){
    assert.equal(r.click(id,{detail:0},'.results'),true)
    assert.equal(r.state.url,'#read/templates/demo/'+id)
    assert.deepEqual(r.state.scrolls.at(-1),[id,'start'])
    assert.equal(r.state.activeElement,id)
    assert.equal(r.attrs.get(id).get('tabindex'),'-1')
  }
  assert.equal(r.click('diagram-1',{detail:1},'.results'),true)
  assert.equal(r.state.activeElement,'link:diagram-1')
  assert.equal(r.state.focuses.length,2)
})
