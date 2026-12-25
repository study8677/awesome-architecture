import { readFileSync, existsSync, writeFileSync, realpathSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMarkdownRenderer } from 'vitepress'
import { installDiagrams } from '../.vitepress/flows/client.mjs'
import { languageAlternates } from '../.vitepress/i18n.mjs'
import * as data from '../.vitepress/data/catalog.ts'
const root=fileURLToPath(new URL('.',import.meta.url)), dist=resolve(root,'../.vitepress/dist')
const read=name=>readFileSync(resolve(root,name),'utf8')
const groups=['zhTutorial','zhTutorialAdvanced','zhTutorialPractice','zhTutorialCollab','zhTutorialStack','zhTutorialOrg'].map(k=>data[k].filter(i=>/^\d\d/.test(i.text)))
const catalog={groups, templates:data.TEMPLATE_CATALOG.map(t=>({...t.zh,slug:t.slug,cat:t.cat,link:'/templates/'+t.slug+'/README'})),cases:data.zhCases.slice(1)}
catalog.topics=[...data.zhTutorialTraining]
// References are searchable but retain their original VitePress pages.
catalog.references=data.zhTutorial.filter(i=>i.text.startsWith('附录 · '))
catalog.supplements=[{slug:'ai-native-organization',cat:'ai',name:'AI 原生组织专题',link:'/templates/ai-native-organization/README'}]
const docs=[...groups.flat(),...catalog.templates,...catalog.cases,...catalog.topics,...catalog.supplements]
// Use the same source-file pairing rules as the static VitePress pages.
const sourceExists=path=>!['README.md','README_en.md','CONTRIBUTING.md','templates/_TEMPLATE.md'].includes(path)&&existsSync(resolve(root,'..',path))
const metadataPaths=new Set(['', '/tutorial/README', '/templates/README', '/cases/README', ...docs.map(item=>item.link)])
catalog.alternates=Object.fromEntries([...metadataPaths].map(path=>[
  path, languageAlternates(path?path.slice(1)+'.md':'index.md',sourceExists)
]))
for(const {link} of docs)if(!existsSync(resolve(dist,'.'+link+'.html')))console.warn('Missing local document:',link)
// Fenced examples render as code, not components, so blank them before reading props from Markdown.
// VitePress's own parser knows where a fence ends, e.g. together with the quote around it.
const md=await createMarkdownRenderer(resolve(root,'..'))
function stripFences(markdown){
 const lines=markdown.split(/\r?\n/)
 for(const {type,map} of md.parse(markdown,{}))if(type==='fence')lines.fill('',...map)
 return lines.join('\n')
}
// Keep the original VitePress build intact. Provide only the public article body and quiz data.
const articles={}
for(const {link} of docs){
 const html=readFileSync(dist+link+'.html','utf8')
 const source=stripFences(readFileSync(resolve(root,'..')+link+'.md','utf8'))
 const content=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]
 if(!content)throw Error('Missing article '+link)
 const body=content.replace(/ data-v-[a-f\d]+/g,'').replace(/<!--.*?-->/g,'')
 if(link==='/templates/ai-chat-product/README'&&!body.includes('reportFlow'))throw Error('Rebuild VitePress before starting the reader')
 const tests=[...source.matchAll(/<Quiz\b([\s\S]*?)\/>/g)].map(([,props])=>({
   answer:Number(props.match(/:answer="(\d+)"/)?.[1]),why:props.match(/explanation="([^"]*)"/)?.[1]||''
 }))
 if(tests.length!==(body.match(/class="quiz"/g)||[]).length||tests.some(t=>!Number.isInteger(t.answer)))throw Error('Quiz mismatch '+link)
 const verdicts=[...source.matchAll(/<DecisionCard\b([\s\S]*?)\/>/g)].map(([,props])=>props.match(/\bverdict="([^"]*)"/)?.[1]||'')
 const verdict=verdicts[0]
 articles[link]={body,tests,verdict,verdicts}
}
const articleIndex=JSON.stringify(articles).replace(/</g,'\\u003c')
function page(standalone=false,metadata='',landing=''){
return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Awesome Architecture</title>${metadata}
<style>${read('style.css')}
${read('reader.css')}
${read('../.vitepress/flows/diagrams.css')}</style></head><body><a class="readerSkip" href="#reader-title">跳转到正文</a><header></header><main>${landing}</main><footer></footer><dialog aria-label="内容搜索"></dialog>
<script>const contentDB=${standalone?articleIndex:'null'};const catalog=${JSON.stringify(catalog).replace(/</g,'\\u003c')},icons=${read('../.vitepress/flows/icons.json')};\n${read('scenarios.js')}\n${read('reader.js')}
${read('app.js')}
;(${installDiagrams.toString()})();</script></body></html>`
}
function publish(){
 // Retain the VitePress document URLs, English site and SEO tags. Load each
 // reader document separately so the landing page never embeds the full book.
 const file=resolve(dist,'index.html')
 const head=readFileSync(file,'utf8').split('</head>')[0]
 const metadata=(head.match(/<(?:meta (?:property|name="(?:description|theme-color|twitter:))|link rel="(?:icon|canonical|alternate)")[^>]*>/g)||[]).join('\n')
 const escaped=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const links=docs.map(item=>`<li><a href=".${item.link}.html">${escaped(item.name||item.text)}</a></li>`).join('')
 const landing=`<h1>看懂系统架构，学会设计取舍。</h1><p>从真实场景出发，观察系统如何随业务演进。</p><a href="./en/">English</a><ul>${links}</ul>`
 for(const [path,raw] of Object.entries(articles)){
   const folder=resolve(dist,'articles')
   const dest=resolve(folder,'.'+path+'.json')
   if(!dest.startsWith(folder+sep))throw Error('Invalid article path')
   mkdirSync(resolve(dest,'..'),{recursive:true})
   writeFileSync(dest,JSON.stringify(raw))
 }
 writeFileSync(file,page(false,metadata,landing))
 console.log('Published interactive homepage and '+docs.length+' static reader files')
}
if(process.argv.includes('--publish'))publish()
else if(process.argv.includes('--build'))writeFileSync(resolve(root,'index.html'),page(true))
else createServer((req,res)=>{
 try{
 const url=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
 res.setHeader('Cache-Control','no-cache')
 if(url==='/'||url==='/index.html'){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(page());return}
 if(url.startsWith('/articles/')&&url.endsWith('.json')){
  const item=articles[url.slice('/articles'.length,-5)]
  if(!item)throw Error()
  res.setHeader('Content-Type','application/json;charset=utf-8')
  res.end(JSON.stringify(item));return
 }
 let path=resolve(dist,'.'+url)
 if(!extname(path))path+='.html'
 if(!realpathSync(path).startsWith(realpathSync(dist)+sep))throw Error()
 const types={'.css':'text/css','.js':'text/javascript','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ico':'image/x-icon'}
 res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream')
 res.end(readFileSync(path))
 }catch{res.writeHead(404);res.end('Not found')}
}).listen(Number(process.argv[2]||4390),'127.0.0.1',()=>console.log('Preview on 127.0.0.1:'+ (process.argv[2]||4390)))
