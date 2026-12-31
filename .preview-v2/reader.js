// Reader routes are based on the existing catalog, so a URL stays readable when shared locally.
const CANONICAL_SITE='https://study8677.github.io/awesome-architecture/'
const GISCUS_CONFIG={
 repo:'study8677/awesome-architecture',
 repoId:'R_kgDOSlbKGA',
 category:'Announcements',
 categoryId:'DIC_kwDOSlbKGM4C9yTw',
 origin:'https://giscus.app'
}
const ANNOTATION_STORAGE_KEY='awesome-arch-annotations-enabled'
const HYPOTHESIS_SCRIPT_ID='hypothesis-embed-script'
const GISCUS_RETURN_KEY='aa-giscus-return'
let readingSession,hypothesisBoundUrl=null,activeReaderPath=null,readerClickState=null

function canonicalDocUrl(path){
 if(!path)return CANONICAL_SITE
 const clean=path.replace(/^\/+/,'').replace(/\.html$/,'')
 return new URL(clean,CANONICAL_SITE).href
}
function giscusTerm(path){
 return new URL(canonicalDocUrl(path)).pathname.replace(/^\/+/,'').replace(/\.html$/,'')
}
function giscusThemeName(){
 return document.documentElement.dataset.theme==='dark'?'dark':'light'
}
function setCanonicalMetadata(path){
 const href=canonicalDocUrl(path)
 let link=document.querySelector('link[rel="canonical"]')
 if(!link){
  link=document.createElement('link')
  link.rel='canonical'
  document.head.appendChild(link)
 }
 link.href=href
 document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(alternate=>alternate.remove())
 for(const alternate of catalog.alternates?.[path||'']||[]){
  const language=document.createElement('link')
  language.rel='alternate'
  language.hreflang=alternate.hreflang
  language.href=new URL(alternate.href,CANONICAL_SITE).href
  document.head.appendChild(language)
 }
 let backlink=document.querySelector('meta[name="giscus:backlink"]')
 if(!backlink){
  backlink=document.createElement('meta')
  backlink.name='giscus:backlink'
  document.head.appendChild(backlink)
 }
 backlink.content=href
 return href
}
function isAnnotationsEnabled(){
 // A loaded script counts too: when storage refuses the write, annotations stay on until the page is reloaded.
 if(hypothesisBoundUrl)return true
 try{return localStorage.getItem(ANNOTATION_STORAGE_KEY)==='1'}catch{return false}
}
function loadHypothesis(targetUrl){
 if(document.getElementById(HYPOTHESIS_SCRIPT_ID)){
  if(hypothesisBoundUrl&&targetUrl&&hypothesisBoundUrl!==targetUrl){
   location.reload()
  }
  return
 }
 hypothesisBoundUrl=targetUrl||canonicalDocUrl('')
 const s=document.createElement('script')
 s.id=HYPOTHESIS_SCRIPT_ID
 s.src='https://hypothes.is/embed.js'
 s.async=true
 document.head.appendChild(s)
}
function toggleAnnotations(targetUrl){
 if(isAnnotationsEnabled()){
  try{localStorage.removeItem(ANNOTATION_STORAGE_KEY)}catch{}
  location.reload()
 }else{
  try{localStorage.setItem(ANNOTATION_STORAGE_KEY,'1')}catch{}
  const btn=$('.comments__annotate')
  if(btn){
   btn.classList.add('on')
   btn.setAttribute('aria-pressed','true')
   btn.textContent='🖍️ 划词标注已开启 · 点击关闭'
  }
  loadHypothesis(targetUrl)
 }
}
function syncCommentsTheme(){
 const iframe=document.querySelector('iframe.giscus-frame')
 iframe?.contentWindow?.postMessage(
  {giscus:{setConfig:{theme:giscusThemeName()}}},
  GISCUS_CONFIG.origin
 )
}
function commentsMarkup(withAnnotations=true){
 const enabled=isAnnotationsEnabled()
 const annotateBtn=withAnnotations?`<button type="button" class="comments__annotate${enabled?' on':''}" data-do="annotate" aria-pressed="${enabled}" title="由 Hypothesis (hypothes.is) 提供。开启后，选中正文文字即可高亮 + 评论；右侧会出现侧边栏。">${enabled?'🖍️ 划词标注已开启 · 点击关闭':'🖍️ 启用划词标注(Hypothesis)'}</button>`:''
 return `<div class="comments" role="region" aria-label="评论区"><div class="comments__head"><h2 class="comments__title">💬 评论</h2>${annotateBtn}</div><div class="giscus"></div></div>`
}
function mountComments(path,{withAnnotations=true}={}){
 const canonicalUrl=setCanonicalMetadata(path)
 try{if(location.hash)sessionStorage.setItem(GISCUS_RETURN_KEY,location.hash)}catch{}
 const host=$('.comments .giscus')
 if(host){
  host.innerHTML=''
  const s=document.createElement('script')
  s.src=GISCUS_CONFIG.origin+'/client.js'
  const attrs={
   'data-repo':GISCUS_CONFIG.repo,
   'data-repo-id':GISCUS_CONFIG.repoId,
   'data-category':GISCUS_CONFIG.category,
   'data-category-id':GISCUS_CONFIG.categoryId,
   'data-mapping':'specific',
   'data-term':giscusTerm(path),
   'data-strict':'0',
   'data-reactions-enabled':'1',
   'data-emit-metadata':'0',
   'data-input-position':'top',
   'data-theme':giscusThemeName(),
   'data-lang':'zh-CN',
   'data-loading':'lazy'
  }
  for(const [k,v] of Object.entries(attrs))s.setAttribute(k,v)
  s.crossOrigin='anonymous'
  s.async=true
  host.appendChild(s)
 }
 const btn=$('.comments__annotate')
 if(btn)btn.dataset.canonical=canonicalUrl
 if(withAnnotations&&isAnnotationsEnabled()){
  loadHypothesis(canonicalUrl)
 }
}
function readerLink(path) {
 const [,section,slug]=path.split('/')
 if(!slug || slug==='README' || !['templates','tutorial','cases'].includes(section))return ''
 const id=section==='tutorial'?slug.match(/^T?\d\d/)?.[0]:slug
 return id?'#read/'+section+'/'+id:''
}
function englishHref(path=activeReaderPath){
 if(!path)return original('/en/')
 const clean=path.replace(/^\/+/,'').replace(/\.html$/,'')
 const section=clean.split('/')[0]
 return ['tutorial','templates','cases'].includes(section)?original('/en/'+clean):original('/en/')
}
function resetReaderTabOrder(){
 // The browser can retain a sequential focus origin after replacing or
 // scrolling the document, bypassing the first link.
 const body=$('body')
 body.setAttribute('tabindex','-1')
 body.focus({preventScroll:true})
 body.removeAttribute('tabindex')
}
function resetReader(){
 readingSession?.abort()
 readingSession=null
 activeReaderPath=null
 readerClickState=null
 document.body.classList.remove('reading')
}
function scrollToHeading(id,focusTarget=false){
 const h=document.getElementById(id)
 if(!h)return
 h.scrollIntoView({block:'start'})
 if(focusTarget){
  // Start the next keyboard navigation from the heading or figure, without a new tab stop.
  if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1')
  h.focus({preventScroll:true})
 }
}
function bindReaderClicks(path,signal,getFigures){
 document.addEventListener('click',e=>{
  const el=e.target.closest('[data-reader],[data-jump]')
  if(!el||el.disabled)return
  const {reader,jump}=el.dataset
  if(jump&&(e.ctrlKey||e.metaKey||e.shiftKey)&&el.closest('.toc'))return
  e.preventDefault()
  if(jump){
   dialog.close()
   history.replaceState(null,'',readerLink(path)+'/'+encodeURIComponent(jump))
   scrollToHeading(jump,e.detail===0&&Boolean(el.closest('.toc,.results')))
  }else if(reader==='diagrams'){
   const figures=getFigures()
   if(!figures.length)return
   dialog.classList.remove('sheet')
   dialog.setAttribute('aria-label','本页图解')
   dialog.innerHTML=`<div class="indexHead"><strong>本页图解</strong><button class="tool" data-do="close" aria-label="关闭">${icon('x')}</button></div><div class="results"></div>`
   for(const [i,figure] of figures.entries()){
    const a=document.createElement('a')
    a.href=readerLink(path)+'/'+figure.id
    a.dataset.jump=figure.id
    const n=document.createElement('small')
    n.textContent=String(i+1).padStart(2,'0')
    a.append(n,figure.querySelector('figcaption strong').textContent)
    $('.results').append(a)
   }
   dialog.showModal()
  }else if(reader==='top'){
   history.replaceState(null,'',readerLink(path))
   window.scrollTo(0,0)
   $('article h1')?.focus({preventScroll:true})
  }else{
   const toc=$('.toc')
   if(reader==='outline'&&!toc?.children?.length)return
   const label=reader==='shelf'?'同类文章':'本页目录'
   dialog.classList.add('sheet');dialog.setAttribute('aria-label',label)
   dialog.innerHTML=`<div class="rDrawer"><button class="tool" data-do="close" aria-label="关闭">${icon('x')}</button><strong>${label}</strong>${reader==='shelf'?$('.shelf').innerHTML:toc.outerHTML}</div>`
   dialog.showModal()
  }
 },{signal})
}
function readerLabel(item){
 return item.name||item.text.replace(/^\d+ · /,'').replace(/^[A-Za-z]+:/,'')
}
function readerSidebar(type,active,sections,label){
 const itemLink=item=>{
  const idx=templates.indexOf(item)
  const mark=item.name?icon(glyphs[idx]||'network',16):'<span>'+item.text.split(' ·')[0]+'</span>'
  return `<a href="${doc(item.link)}" ${item===active?'aria-current="page"':''}>${mark}<span>${readerLabel(item)}</span></a>`
 }
 return `<a class="shelfTitle" href="#${page}">${icon(type==='tutorial'?'book-open':type==='cases'?'ticket':'layers',19)}${label}</a>`+
 sections.map(([title,list])=>`<details ${list.includes(active)?'open':''}><summary>${title}${icon('chevron-down',15)}</summary>${list.map(itemLink).join('')}</details>`).join('')
}
function openReader(type,slug,section){
 const config={
  tutorial:['learn','学习路线',[...lessons,...catalog.topics],[...groups.map((g,i)=>[subjects[i],g]),['专题',catalog.topics]]],
  templates:['templates','架构模板',[...templates,...catalog.supplements],[...Object.keys(categories).slice(1).map(k=>[categories[k],templates.filter(t=>t.cat===k)]),['专题',catalog.supplements]]],
  cases:['cases','实战案例',cases,[['项目推演',cases]]]
 }
 if(!Object.hasOwn(config,type))return false
 const [route,label,list,parts]=config[type]
 const index=list.findIndex(item=>readerLink(item.link)==='#read/'+type+'/'+slug)
 if(index<0)return false
 page=route
 const active=list[index],title=readerLabel(active),group=parts.find(p=>p[1].includes(active))[0]
 const session=readingSession=new AbortController()
 let skipped=false
 activeReaderPath=active.en===false?null:active.link
 document.body.classList.add('reading')
 frame()
 document.title=title+' · Awesome Architecture'
 const code=String(index+1).padStart(2,'0')
 const meta=group==='专题'?'拓展专题':type==='tutorial'?'第 '+code+' 章':type==='cases'?'案例 '+code+' · '+active.text.split('· ')[1].split(':')[0]:categories[active.cat]
 const trail=type==='tutorial'?group:type==='templates'?'模板详情':'案例阅读'
 const assoc=type==='cases'?scenes.findIndex(s=>s.id===(active.id||((active.link||'').match(/\/cases\/([^/]+)\//)||[])[1])):scenes.findIndex(s=>s.template===slug)
 const lab=scenes[assoc]
 const intro=lab?`<a class="labLink" href="${sceneUrl(assoc,1,lab.stages[1].focus)}">${icon('circle-play',17)}体验架构推演${icon('arrow-right',15)}</a>`:''
 const step=(item,dir)=>item?`<a href="${doc(item.link)}"><small>${dir}</small><strong>${readerLabel(item)}</strong></a>`:'<span></span>'
 const sidebar=readerSidebar(type,active,parts,label)
 $('main').className='reader'
 $('main').innerHTML=`<div class="readProgress"></div>
 <aside class="shelf">${sidebar}</aside>
 <article>
 <div class="rTop"><div class="crumb"><a href="#home">首页</a>${icon('chevron-right',14)}<a href="#${route}">${label}</a>${icon('chevron-right',14)}${trail}</div>
 <a class="source" target="_blank" rel="noopener" href="${original(active.link)}">原版页面 ${icon('arrow-up-right',14)}</a></div>
 <div class="readTools"><button data-reader="shelf">${icon('library-big',16)} 同类文章</button><button data-reader="outline" disabled>${icon('list-ordered',16)} 本页目录</button></div>
 <div class="byline"><b>${meta}</b><span id="estimate"></span>${intro}</div>
 <h1 id="reader-title" tabindex="-1">${title}</h1>
 <div class="story" aria-busy="true">正在载入正文…</div>
 <div class="adjacent">${step(list[index-1],'上一篇')}${step(list[index+1],'下一篇')}</div>
 ${commentsMarkup(true)}
 </article>
 <aside class="outline"><div class="outlineTitle">${icon('list-ordered',16)}本页目录</div><div class="toc"></div>
 <button data-reader="top">${icon('arrow-left',15)}回到顶部</button></aside>`
 // The hash identifies the document; focus the heading without replacing that route.
 $('.readerSkip')?.addEventListener('click',e=>{
  e.preventDefault()
  skipped=true
  const heading=$('article h1')
  heading.focus({preventScroll:true})
  heading.scrollIntoView({block:'start'})
 },{signal:session.signal})
 resetReaderTabOrder()
 window.scrollTo(0,0)
 const currentLink=$('.shelf [aria-current]')
 if(currentLink.offsetTop>window.innerHeight*.6) $('.shelf').scrollTop=currentLink.offsetTop-170
 const path=active.link
 setCanonicalMetadata(path)
 // Keep shelf and return-to-top usable before or without a loaded article body.
 const clickState=readerClickState={path,signal:session.signal,figures:[]}
 bindReaderClicks(path,session.signal,()=>clickState.figures)
 const source=contentDB?Promise.resolve(contentDB[path]):fetch(new URL('articles'+path+'.json',siteRoot),{signal:session.signal}).then(r=>{
   if(!r.ok)throw Error('article unavailable')
   return r.json()
 })
 source.then(data=>{
  if(session.signal.aborted)return
  fillReader(data,path,skipped?'':section,session.signal)
 }).catch(err=>{
  if(session.signal.aborted)return
  console.error(err)
  const story=$('.story')
  story.innerHTML=`暂时无法载入正文，请<a href="${original(path)}">打开原版页面</a>。`
  story.setAttribute('aria-busy','false')
 })
 return true
}
function decodeSection(value){
 try{return decodeURIComponent(value)}
 catch{return value}
}
function fillReader(data,path,section,signal){
 const story=$('.story')
 const fragment=document.createElement('template')
 fragment.innerHTML=data.body
 const body=fragment.content.querySelector('.vp-doc > div')
 body.querySelectorAll('h1,.header-anchor,.quiz-icon,script,iframe,style').forEach(n=>n.remove())
 body.querySelectorAll('a[href]').forEach(a=>{
  const href=a.getAttribute('href')
  if(/^https?:|^mailto:/i.test(href))return
  if(href.startsWith('#')){a.dataset.jump=decodeURIComponent(href.slice(1));a.href=readerLink(path);return}
  const dest=new URL(href,original(path))
  const internalPath=dest.pathname.startsWith(siteRoot.pathname)?'/'+dest.pathname.slice(siteRoot.pathname.length):dest.pathname
  const link=decodeURIComponent(internalPath).replace(/\.(html|md)$/,'')
  const item=[...lessons,...templates,...cases,...catalog.topics,...catalog.supplements].find(t=>t.link===link)
  a.href=item?readerLink(link)+(dest.hash?'/'+encodeURIComponent(decodeURIComponent(dest.hash.slice(1))):''):
   ({'/tutorial/README':'#learn','/templates/README':'#templates','/cases/README':'#cases','/':'#home'})[link] ||original(link)+dest.hash
 })
 body.querySelectorAll('h2,h3').forEach(h=>{
   if(h.firstChild?.nodeType===3)h.firstChild.textContent=h.firstChild.textContent.replace(/^[🧪📚🧠📌🎯⚖📝🧭️\s]+/u,'').replace(/\s*⭐\s*$/u,'')
 })
 body.querySelectorAll('table').forEach(t=>{
  const shell=document.createElement('div');shell.className='tableScroll'
  t.replaceWith(shell);shell.append(t)
 })
 const copyButtons=body.querySelectorAll('button.copy')
 if(copyButtons.length){
  const copyStatus=document.createElement('span')
  copyStatus.className='srOnly'
  copyStatus.setAttribute('role','status')
  copyStatus.setAttribute('aria-live','polite')
  copyStatus.setAttribute('aria-atomic','true')
  body.append(copyStatus)
  let statusAttempt=0
  copyButtons.forEach(btn=>{
   btn.innerHTML=icon('clipboard-list',16);btn.title='复制代码';btn.setAttribute('aria-label','复制代码')
   let resetTimer,attempt=0
   btn.onclick=async()=>{
    clearTimeout(resetTimer)
    const current=++attempt,currentStatus=++statusAttempt
    try{await navigator.clipboard.writeText(btn.parentNode.querySelector('pre').textContent);if(current!==attempt)return;btn.innerHTML=icon('check',16);if(currentStatus===statusAttempt)copyStatus.textContent='已复制代码'}
    catch{if(current!==attempt)return;btn.textContent='请手动复制';if(currentStatus===statusAttempt)copyStatus.textContent='复制失败，请手动复制'}
    clearTimeout(resetTimer)
    resetTimer=setTimeout(()=>{
     btn.innerHTML=icon('clipboard-list',16)
     if(currentStatus===statusAttempt)copyStatus.textContent=''
    },1800)
   }
  })
 }
 body.querySelectorAll('.quiz').forEach((quiz,i)=>{
   const opts=[...quiz.querySelectorAll('button.quiz-opt')],test=data.tests[i]
   const answer=document.createElement('div');answer.setAttribute('role','status')
   quiz.append(answer)
   opts.forEach((btn,n)=>btn.onclick=()=>{
    opts.forEach(o=>o.setAttribute('aria-pressed',o===btn))
    const right=test.answer===n
    answer.className=right?'correct':'retry'
    answer.textContent=right?'回答正确。'+test.why:'再想想，试试其他选项。'
   })
 })
 body.querySelectorAll('.dc-btn').forEach((b,i)=>{
  const list=Array.isArray(data.verdicts)?data.verdicts:[]
  const verdict=document.createElement('p');verdict.hidden=true;verdict.textContent=list[i]??data.verdict??'';b.after(verdict)
  b.setAttribute('aria-expanded','false')
  b.textContent='查看取舍'
  b.onclick=()=>{verdict.hidden=!verdict.hidden;b.setAttribute('aria-expanded',String(!verdict.hidden));b.textContent=verdict.hidden?'查看取舍':'收起说明'}
 })
 const rawLength=Array.from(body.querySelectorAll('.flowOriginal')).reduce((n,el)=>n+el.textContent.replace(/\s/g,'').length,0)
 const minutes=Math.max(1,Math.round((body.textContent.replace(/\s/g,'').length-rawLength)/380))
 story.replaceChildren(...body.childNodes);story.setAttribute('aria-busy','false')
 $('#estimate').innerHTML=icon('clock',14)+'约 '+minutes+' 分钟阅读'
 const headings=$$('.story h2')
 const toc=$('.toc')
 for(const h of headings){
  const b=document.createElement('a')
  b.href=readerLink(path)+'/'+encodeURIComponent(h.id)
  b.dataset.jump=h.id
  b.textContent=h.textContent.trim().replace(/^([一二三四五六七八九十]+、|\d+\.\s*)/,'').split(/[：:]/)[0]
  b.title=h.textContent.trim()
  toc.append(b)
 }
 const outlineButton=$('[data-reader="outline"]')
 if(outlineButton)outlineButton.disabled=!headings.length
 const figures=Array.from(story.querySelectorAll('figure.reportFlow'))
 if(figures.length){
  const entry=document.createElement('button')
  entry.className='diagramIndex'
  entry.dataset.reader='diagrams'
  entry.innerHTML=icon('workflow',15)+'本页图解 · '+figures.length
  $('.byline').insertBefore(entry,$('.labLink')||null)
 }
 const links=Array.from(toc.children)
 const bar=$('.readProgress')
 function update(){
  const maxScroll=document.documentElement.scrollHeight-innerHeight
  const scrollable=maxScroll>3
  const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-3
  const index=atEnd?headings.length-1:Math.max(0,headings.findLastIndex(h=>h.getBoundingClientRect().top<135))
  links.forEach((l,i)=>{
   const here=i===index
   l.classList.toggle('here',here)
   if(here)l.setAttribute('aria-current','location')
   else l.removeAttribute('aria-current')
  })
  bar.style.display=scrollable?'':'none'
  bar.style.width=Math.min(100,100*scrollY/Math.max(1,maxScroll))+'%'
 }
 if(readerClickState&&readerClickState.path===path&&(!signal||signal===readerClickState.signal)){
  readerClickState.figures=figures
 }else{
  bindReaderClicks(path,signal,()=>figures)
 }
 window.addEventListener('scroll',update,{passive:true,signal})
 window.addEventListener('resize',update,{passive:true,signal})
 if(section){
  scrollToHeading(decodeSection(section))
  // Don't steal focus if someone has already started navigating the new page.
  if(document.body&&document.activeElement===document.body)resetReaderTabOrder()
 }
 mountComments(path,{withAnnotations:true})
 update()
}
