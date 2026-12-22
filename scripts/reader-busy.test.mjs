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

function reader(){
  const requests=[]
  let story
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
  const list=['one','two'].map(slug=>({link:'/templates/'+slug,name:slug,cat:'demo'}))
  const context=vm.createContext({
    $:selector=>selector==='.story'?story.node:stub,$$:()=>[],icon:()=>'',dialog:stub,window:stub,
    localStorage:stub,sessionStorage:stub,URL,AbortController,scrollY:0,innerHeight:0,
    console:{error:()=>{}},contentDB:null,siteRoot:new URL('https://example.test/'),
    lessons:[],groups:[],subjects:[],cases:[],scenes:[],glyphs:[],templates:list,
    categories:{all:'all',demo:'demo'},catalog:{topics:[],supplements:[]},page:'',
    frame:()=>{},doc:link=>link,original:link=>'https://example.test/original'+link,sceneUrl:()=>'',
    fetch:(url,{signal})=>new Promise((resolve,reject)=>requests.push({url:String(url),signal,resolve,reject})),
    document:{title:'',body:{classList:stub},documentElement:stub,head:stub,addEventListener:()=>{},
      querySelector:()=>stub,createElement:()=>stub,getElementById:()=>null}
  })
  vm.runInContext(source,context)
  return {
    requests,
    open(slug){
      const {state,node}=newStory()
      context.resetReader()
      story={node}
      assert.equal(context.openReader('templates',slug,''),true)
      return state
    }
  }
}
const article={ok:true,json:()=>({body:'',tests:[],verdict:''})}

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
