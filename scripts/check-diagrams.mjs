import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { specsFor, fingerprint } from '../.vitepress/flows/bindings.mjs'
import { parseDiagram, renderDiagram } from '../.vitepress/flows/render.mjs'

const manifest = '.vitepress/flows/sources.json'
const paths = ['tutorial','templates','cases','en/tutorial','en/templates','en/cases']
const sources = {}
const statistics = {}
const seen = new Set()
let checks = 0
function walk(folder) {
  for (const e of readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name < b.name?-1:1)) {
    const path = folder+'/'+e.name
    if(e.isDirectory())walk(path)
    else if(path.endsWith('.md') && path!=='templates/_TEMPLATE.md') check(path)
  }
}
function check(path) {
  const fences = [...readFileSync(path,'utf8').replace(/^> ?/gm,'').matchAll(/^```([^\n]*)\n([\s\S]*?)^```\s*$/gm)]
  if (!fences.length) return
  const specs = specsFor(path) || {}
  const signatures = sources[path] = []
  const part = path.slice(0,path.indexOf('/',path.startsWith('en/')?3:0))
  const counts = statistics[part] ||= {diagrams:0, original:0, pages:0}
  counts.pages++
  for(const key of Object.keys(specs))assert(fences[key],path+' orphan '+key)
  for(const [index,[,lang,raw]] of fences.entries()){
    const key = path+'['+index+']'
    const signature = fingerprint(raw)
    const slot = signatures.indexOf(signature)
    if(slot!==-1)assert.equal(specs[slot],specs[index],key+' duplicate block mismatch')
    signatures.push(signature)
    const spec = specs[index]
    if(!spec){
      counts.original++
      if(process.argv.includes('--list-raw'))console.log(key, lang, raw.slice(0,40).replaceAll('\n',' '))
      continue
    }
    assert(['','text'].includes(lang.trim()),key+' is code: '+lang)
    if(!['sync-report','async-report'].includes(spec)){
      const {rows} = parseDiagram(spec)
      for(const row of rows){
        assert(row.nodes.length<=5,key+' has too many nodes: '+row.nodes.length)
        assert(!/[>|~]/.test(row.label),key+' bad row title')
      }
    }
    const markup=renderDiagram(spec,raw,index,path.startsWith('en/'))
    assert(markup.includes('class="flowGraphic"') && markup.includes('class="flowOriginal"'),key)
    assert(!markup.includes('>undefined<'),key)
    seen.add(key)
    counts.diagrams++
  }
  if(process.argv.includes('--dist')){
    const file='.vitepress/dist/'+path.replace(/\.md$/,'.html')
    assert(existsSync(file),file)
    const html=readFileSync(file,'utf8')
    const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]
    assert(main,path+' missing main')
    const figures=[...main.matchAll(/<figure\b[^>]*class="reportFlow vp-raw"[^>]*>([\s\S]*?)<\/figure>/g)]
    assert.equal(figures.length,Object.keys(specs).length,path+' built diagram count')
    const originals=[...main.matchAll(/<div class="language-[^"]*"/g)]
    assert.equal(originals.length+figures.length,fences.length,path+' fence preservation')
    const decode=s=>s.replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&#39;',"'").replaceAll('&#x27;',"'").replaceAll('&quot;','"').replaceAll('&amp;','&')
    figures.forEach(([,html],i)=>{
      const slot=Number(Object.keys(specs)[i])
      const raw=html.match(/<pre[^>]*class="flowOriginal"[^>]*>([\s\S]*?)<\/pre>/)?.[1]
      assert(raw,path+' missing original '+slot)
      assert.equal(decode(raw).trim(),fences[slot][2].trim(),path+' different original '+slot)
      assert(html.includes('data-flow="graph"') && html.includes('data-flow="text"') && html.includes('data-flow="copy"'),path+' missing controls')
      checks++
    })
  }
}
paths.forEach(walk)
if(process.argv.includes('--refresh')){
  writeFileSync(manifest,'{\n'+Object.entries(sources).map(([p,v])=>'  '+JSON.stringify(p)+': '+JSON.stringify(v)).join(',\n')+'\n}\n')
}else{
  assert.deepEqual(JSON.parse(readFileSync(manifest,'utf8')),sources,'Review changed source fences and their diagram descriptions before refreshing the manifest.')
}
console.table(statistics)
console.log(seen.size+' diagrams'+(checks?', '+checks+' verified in built HTML':''))
