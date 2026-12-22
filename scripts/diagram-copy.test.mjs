import assert from 'node:assert/strict'
import test from 'node:test'
import { installDiagrams } from '../.vitepress/flows/client.mjs'

function setup(t) {
  let now = 0
  let nextId = 1
  let click
  const timers = new Map()
  const pending = []
  const document = {
    activeElement: null,
    addEventListener(type, handler) { if (type === 'click') click = handler },
    removeEventListener() {}
  }
  const clipboard = {
    writeText: text => new Promise((resolve,reject) => pending.push({text,resolve,reject}))
  }
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis,'navigator')
  Object.defineProperty(globalThis,'navigator',{ configurable:true,value:{clipboard} })
  globalThis.document = document
  const uninstall = installDiagrams()
  t.after(() => {
    uninstall()
    delete globalThis.document
    if (navigatorDescriptor) Object.defineProperty(globalThis,'navigator',navigatorDescriptor)
    else delete globalThis.navigator
  })
  t.mock.method(globalThis,'setTimeout',(fn,ms) => {
    const id = nextId++
    timers.set(id,{fn,at:now+ms})
    return id
  })
  t.mock.method(globalThis,'clearTimeout',id => timers.delete(id))
  const advance = ms => {
    now += ms
    for (const [id,timer] of [...timers].sort((a,b)=>a[1].at-b[1].at)) {
      if (timer.at <= now) {
        timers.delete(id)
        timer.fn()
      }
    }
  }
  function diagram(text) {
    const raw = { textContent:text,hidden:true,focus(){ document.activeElement = raw } }
    const graphic = {hidden:false}
    const status = {textContent:''}
    const modes = ['graph','text'].map(mode => ({
      dataset:{flow:mode},
      pressed:String(mode==='graph'),
      setAttribute(name,value) { assert.equal(name,'aria-pressed'); this.pressed=value }
    }))
    const figure = {
      lang:'en',
      querySelector: selector => ({
        '.flowOriginal':raw,'.flowGraphic':graphic,'.flowStatus':status
      })[selector],
      querySelectorAll: selector => {
        assert.equal(selector,'.flowModes button')
        return modes
      }
    }
    const copy = { dataset:{flow:'copy'},closest:()=>figure }
    return {raw,graphic,status,modes,copy:()=>click({target:{closest:()=>copy}})}
  }
  return {diagram,pending,advance,timers,document}
}

test('diagram copy: a late earlier failure cannot override a newer success',async t=>{
  const {diagram,pending,advance,timers,document} = setup(t)
  const d = diagram('synthetic diagram')
  const first = d.copy(), second = d.copy()
  pending[1].resolve()
  await second
  assert.equal(d.status.textContent,'Copied')
  advance(1000)
  pending[0].reject(new Error('denied'))
  await first
  assert.equal(d.status.textContent,'Copied')
  assert.equal(d.raw.hidden,true)
  assert.equal(d.graphic.hidden,false)
  assert.equal(document.activeElement,null)
  assert.equal(timers.size,1)
  advance(799)
  assert.equal(d.status.textContent,'Copied')
  advance(1)
  assert.equal(d.status.textContent,'')
})

test('diagram copy: a late earlier success cannot override a newer failure',async t=>{
  const {diagram,pending,advance,timers,document} = setup(t)
  const d = diagram('synthetic diagram')
  const first = d.copy(), second = d.copy()
  pending[1].reject(new Error('denied'))
  await second
  assert.equal(d.status.textContent,'Select and copy the source')
  assert.equal(d.raw.hidden,false)
  assert.equal(d.graphic.hidden,true)
  assert.deepEqual(d.modes.map(mode=>mode.pressed),['false','true'])
  assert.equal(document.activeElement,d.raw)
  advance(1000)
  pending[0].resolve()
  await first
  assert.equal(d.status.textContent,'Select and copy the source')
  assert.equal(timers.size,1)
  advance(799)
  assert.equal(d.status.textContent,'Select and copy the source')
  advance(1)
  assert.equal(d.status.textContent,'')
})

test('diagram copy: an earlier completion is ignored while the latest is pending',async t=>{
  const {diagram,pending,timers,document} = setup(t)
  const d = diagram('synthetic diagram')
  const first = d.copy(), second = d.copy()
  pending[0].reject(new Error('denied'))
  await first
  assert.equal(d.status.textContent,'')
  assert.equal(d.raw.hidden,true)
  assert.equal(document.activeElement,null)
  assert.equal(timers.size,0)
  pending[1].resolve()
  await second
  assert.equal(d.status.textContent,'Copied')
  assert.equal(timers.size,1)
})

test('diagram copy: independent diagrams retain their own feedback and reset timers',async t=>{
  const {diagram,pending,advance,document} = setup(t)
  const first = diagram('first diagram'), second = diagram('second diagram')
  const firstCopy=first.copy()
  pending[0].resolve()
  await firstCopy
  advance(1000)
  const secondCopy=second.copy()
  pending[1].reject(new Error('denied'))
  await secondCopy
  assert.equal(first.status.textContent,'Copied')
  assert.equal(second.status.textContent,'Select and copy the source')
  assert.equal(first.raw.hidden,true)
  assert.equal(second.raw.hidden,false)
  assert.equal(second.graphic.hidden,true)
  assert.deepEqual(second.modes.map(mode=>mode.pressed),['false','true'])
  assert.equal(document.activeElement,second.raw)
  assert.deepEqual(pending.map(p=>p.text),['first diagram','second diagram'])
  advance(800)
  assert.equal(first.status.textContent,'')
  assert.equal(second.status.textContent,'Select and copy the source')
  advance(1000)
  assert.equal(second.status.textContent,'')
})
