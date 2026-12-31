const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const icon=(name,size=18)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.box}</svg>`
const {templates,cases,groups}=catalog, lessons=groups.flat()
const github='https://github.com/study8677/awesome-architecture'
const siteRoot=location.protocol==='file:'?new URL('https://study8677.github.io/awesome-architecture/'):new URL('./',location.href)
const original=path=>new URL('.'+path+(path.endsWith('/')?'':'.html'),siteRoot).href
const doc=path=>path==='/tutorial/README'?'#learn':readerLink(path)||original(path)
const colors=['jade','violet','blue','orange','rose','sky']
const glyphs='messages-square puzzle globe smartphone shopping-cart panel-top clapperboard message-square-text link credit-card search car file-text cloud bell ticket route book-open-text bot zap database terminal code-xml workflow brain-circuit braces cpu radio network car boxes'.split(' ')
const featured=[
 ['ai-chat-product','messages-square'],
 ['rag-knowledge-base','book-open-text'],
 ['ecommerce-platform','shopping-cart'],
 ['realtime-chat','message-square-text'],
 ['ai-agent-platform','bot'],
 ['payment-system','credit-card']
]
const featuredTemplates=featured.map(([slug])=>templates.find(t=>t.slug===slug)).filter(Boolean)
const subjects=['架构思维入门','分布式系统','系统设计实战','AI 协同开发','技术栈选型','AI 原生组织']
const categories={all:'全部',common:'经典系统',ai:'AI 原生',agent:'编码与 Agent',prompt:'系统提示词',industrial:'工业与嵌入式'}
const brand=`<a href="#home" class="brand"><b>${icon('layers',24)}</b>Awesome Architecture</a>`
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let page,scene=0,stage=1,focus='queue',paused=motion.matches,choice=-1
const current=()=>scenes[scene].stages[stage]
const sceneUrl=(id=scene,s=stage,n=focus)=>'#case/'+id+'/'+s+'/'+n
const caseId=item=>item?.id||((item?.link||'').match(/\/cases\/([^/]+)\//)||[])[1]
const caseScene=item=>scenes.findIndex(s=>s.id===caseId(item))
const currentCase=()=>cases.find(item=>caseId(item)===scenes[scene]?.id)||cases[scene]
const readingQuestions={'syncroom-collaboration':'协同编辑时，怎样让离线修改安全合并？','feedstream-content':'大 V 发布内容，应该推给所有粉丝吗？','codepilot-agent':'编码 Agent 应该在哪些操作前等待审批？'}
const openDoc=(path,title)=>`<a class="inline" href="${doc(path)}">${title}${icon('arrow-up-right',16)}</a>`
const theme=()=>document.documentElement.dataset.theme==='dark'?'sun':'moon'
const themeLabel=()=>document.documentElement.dataset.theme==='dark'?'切换到浅色模式':'切换到深色模式'
try{document.documentElement.dataset.theme=localStorage.getItem('aa-theme')||'light'}catch{}
function frame(){
 $('header').innerHTML=`<div class="container bar">${brand}<nav>${[['home','首页'],['learn','学习路线'],['templates','架构模板'],['cases','实战案例']].map(([key,t])=>`<a href="#${key}" ${page===key||key==='cases'&&page==='case'?'aria-current="page"':''}>${t}</a>`).join('')}</nav>
 <div class="tools"><button class="search" data-do="search" aria-label="搜索目录">${icon('search',16)}<span>搜索目录</span><kbd>⌘ K</kbd></button><a class="tool locale" href="${typeof englishHref==='function'?englishHref():original('/en/')}" aria-label="English">EN</a><button class="tool" data-do="theme" aria-label="${themeLabel()}" aria-pressed="${document.documentElement.dataset.theme==='dark'}">${icon(theme(),19)}</button><a class="tool git" href="${github}" aria-label="GitHub" target="_blank" rel="noopener">${icon('github',20)}</a><button class="tool mobile" data-do="menu" aria-label="导航菜单" aria-expanded="false">${icon('menu',22)}</button></div></div>`
 $('footer').innerHTML=`<div class="container bar">${brand}<div><a href="${original('/tutorial/README')}">完整文档</a><a href="https://github.com/study8677/architecture-copilot" target="_blank" rel="noopener">AI 架构副驾 ${icon('arrow-up-right',15)}</a><a href="${github}" target="_blank" rel="noopener">GitHub ${icon('arrow-up-right',15)}</a></div></div>`
}
function tiles(items){
 return items.map(t=>{
 const i=templates.indexOf(t),f=featured.findIndex(([slug])=>slug===t.slug),c=f>=0?f:i>=0?i%6:2
 const glyph=f>=0?featured[f][1]:i>=0?glyphs[i]:'book-open-text'
 return `<a class="tile ${colors[c]}" href="${doc(t.link)}"><div class="tileHead"><span class="badge">${icon(glyph,22)}</span><h3>${t.name}</h3>${icon('arrow-up-right',18)}</div><div class="tags">${(t.desc||'').split(' · ').filter(Boolean).map(s=>`<span>${s}</span>`).join('')}</div></a>`
 }).join('')
}
function caseList(count){
 return cases.slice(0,count).map((item,i)=>{
  const si=caseScene(item),lab=scenes[si],question=lab?.question||readingQuestions[caseId(item)]||item.text.split(':')[1]
  return `<a class="caseRow" href="${lab?sceneUrl(si,1,lab.stages[1].focus):doc(item.link)}"><span class="num">0${i+1}</span><div><small>${item.text.split(':')[0].split('·')[1]} · ${item.text.split(':')[1]}</small><h3>${question}</h3></div><span class="type">${lab?'交互推演':'阅读案例'}</span>${icon(lab?'arrow-right':'arrow-up-right')}</a>`
 }).join('')
}
const heading=(title,link,more)=>`<div class="sectionTitle"><h2>${title}</h2><a class="inline" href="#${link}">${more}${icon('arrow-right',17)}</a></div>`
function home(){
 scene=0
 return `<div class="hero"><div class="pitch">
 <div class="eyebrow"><i></i> 开源架构学习平台</div>
 <h1>看懂系统架构，<br><em>学会设计取舍。</em></h1>
 <p>从真实场景出发，观察系统如何随业务演进，<br class="wide">理解每一次架构决策背后的原因和代价。</p>
 <div class="actions"><a class="primary" id="start" href="${sceneUrl()}">体验架构推演 ${icon('arrow-right',18)}</a><a class="secondary" href="#learn">${icon('book-open',17)} 开始学习</a></div>
 <div class="stats">${[[lessons.length,'章教程','learn'],[templates.length,'个架构模板','templates'],[cases.length,'个实战案例','cases']].map(([n,title,link])=>`<a href="#${link}"><strong>${n}</strong>${title}</a>`).join('')}</div></div>
 <div id="board"></div></div>
 <section>${heading('精选架构模板','templates','查看全部 '+templates.length+' 个')}<div class="grid">${tiles(featuredTemplates)}</div></section>
 <section>${heading('实战案例','cases','查看全部案例')}<div class="rows">${caseList(3)}</div></section>
 <section>${heading('学习路线','learn','查看完整路线')}<div class="road">${subjects.map((s,i)=>`<a href="#learn/${i}"><small>0${i+1}</small><b>${s}</b><span>${groups[i].length} 章</span></a>`).join('')}</div></section>`
}
function board(){
 let s=scenes[scene],a=current(),d=page==='case'
 $('#board').innerHTML=`<div class="panel"><div class="panelTop"><strong>${icon(d?'workflow':s.icon,20)}${d?'架构演进':s.name}</strong>
 <div class="switch">${s.stages.map((b,i)=>`<button data-stage="${i}" aria-pressed="${i===stage}">${b.name}</button>`).join('')}</div></div>
 <div class="canvas"><div class="graph"><svg class="wires" aria-hidden="true"></svg>${a.keys.map(k=>`<button data-node="${k}" aria-pressed="${k===focus}" class="node ${k===a.focus?'key':''}">${icon(nodes[k][1],23)}<span>${nodes[k][0]}</span></button>`).join('')}</div>
 <div class="mapControls"><span>${icon('mouse-pointer-click',15)} 点击节点查看说明</span><button data-do="pause" aria-label="${paused?'播放':'暂停'}数据流">${icon(paused?'play':'pause',15)}</button>${!d?`<a id="more" aria-label="打开完整推演" href="${sceneUrl()}">${icon('maximize-2',15)}</a>`:''}</div></div>
 <div class="note" aria-live="polite"></div></div>`
 showNode();draw()
}
function showNode(){
 const a=current(), [name,glyph,role,why,cost]=nodes[focus]
 $$('[data-node]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.node===focus))
 if(page==='home'){
 $('#start').href=$('#more').href=sceneUrl()
 $('.note').innerHTML=`${icon('lightbulb',18)}<div><b>${name}</b><span>${role}</span></div>`
 }else{
 history.replaceState(null,'',sceneUrl())
 $('.note').innerHTML=`${icon('activity',18)}<div><b>${a.metric}</b><span>${a.signal}</span></div>`
 $('#inspector').innerHTML=`<div class="inspectHead"><span class="badge">${icon(glyph,22)}</span><h3>${name}</h3></div><p>${role}</p><h4>为什么这样设计</h4><p>${why}</p><h4>代价与风险</h4><p>${cost}</p>${openDoc('/templates/'+scenes[scene].template+'/README','查看对应架构模板')}`
 }
}
function draw(){
 const g=$('.graph')
 if(!g||!g.clientWidth)return
 const a=current(),w=g.clientWidth,h=g.clientHeight,vertical=w<455,nn=$$('.node'),n=nn.length
 const layout=scene===0&&stage===1?[[0,.5],[1,.5],[2,0],[3,0],[2,1],[3,1]]:
 scene===0?[[0,.5],[1,.5],[2,.5],[3,0],[3,1]]:
 scene===1&&stage===0?[[0,.5],[1,.5],[2,0],[2,1],[3,1]]:
 n===6?[[0,0],[1.5,0],[3,0],[3,1],[1.5,1],[0,1]]:[[0,0],[1.5,0],[3,.5],[1.5,1],[0,1]]
 const bw=nn[0].offsetWidth,bh=nn[0].offsetHeight
 let coords=layout.map(([c,r],i)=>{
  const x=bw/2+(w-bw)*(vertical?r:c/3), y=bh/2+(h-bh)*(vertical?c/3:r)
  nn[i].style.left=x+'px';nn[i].style.top=y+'px'
  return [x,y]
 })
 let svg=$('.wires')
 svg.setAttribute('viewBox',`0 0 ${w} ${h}`)
 svg.innerHTML='<defs><marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--line)"/></marker></defs>'+a.edges.map(([i,j],idx)=>{
 let [x,y]=coords[i],[u,v]=coords[j], dx=u-x,dy=v-y
 const across=vertical?dy===0:dx!==0
 let path
 if(scene===0&&stage===1&&i==='4'&&j==='3'){
   if(vertical){x-=bw/2;u+=bw/2+4;v+=bh*.22;y-=bh*.22}
   else{y-=bh/2;v+=bh/2+4;x+=bw*.18;u-=bw*.18}
   path=vertical?`M${x} ${y} C${(x+u)/2} ${y},${(x+u)/2} ${v},${u} ${v}`:`M${x} ${y} C${x} ${(y+v)/2},${u} ${(y+v)/2},${u} ${v}`
 }else if(across){
  x+=Math.sign(dx)*bw/2; u-=Math.sign(dx)*(bw/2+4)
  const mid=(u+x)/2
  path=`M${x} ${y} C${mid} ${y},${mid} ${v},${u} ${v}`
 }else{
  y+=Math.sign(dy)*bh/2; v-=Math.sign(dy)*(bh/2+4)
  const mid=(y+v)/2
  path=`M${x} ${y} C${x} ${mid},${u} ${mid},${u} ${v}`
 }
 return `<path d="${path}" fill="none" stroke="var(--line)" stroke-width="1.6" marker-end="url(#arr)"/>`+(paused?'':`<circle r="3" fill="var(--green)"><animateMotion dur="${1.7+idx*.17}s" begin="-${idx+.7}s" repeatCount="indefinite" path="${path}"/></circle>`)
 }).join('')
}
function syncPause(el=$('[data-do="pause"]')){
 if(!el)return
 el.innerHTML=icon(paused?'play':'pause',15)
 el.setAttribute('aria-label',(paused?'播放':'暂停')+'数据流')
}
function casePage(){
 const s=scenes[scene], c=currentCase()
 return `<div class="crumb"><a href="#home">首页</a>${icon('chevron-right',14)}<a href="#cases">实战案例</a>${icon('chevron-right',14)}${s.name}</div><div class="sectionTitle"><h2>${s.question}</h2>${openDoc(c?.link||'','阅读案例原文')}</div>
 <div class="lab"><div id="board"></div><aside id="inspector" aria-live="polite"></aside></div>
 <div class="under">教学推演 · 数值为案例估算或设计目标，无实时流量接入。</div>
 <div class="exercise"><div class="eyebrow">${icon('git-branch')} 决策练习</div><h3>${s.quiz}</h3>
 <div class="options">${s.options.map(([t],i)=>`<button data-option="${i}" aria-pressed="false"><b>${'ABC'[i]}</b>${t}</button>`).join('')}</div><div id="answer" aria-live="polite"></div></div>
 <div class="sectionTitle next">${openDoc(lessons[s.chapter-1].link,'相关章节 · '+lessons[s.chapter-1].text)}<a class="inline" href="${sceneUrl((scene+1)%scenes.length,1,'')}">下一案例 ${icon('arrow-right')}</a></div>${commentsMarkup(true)}`
}
function match(row,q){
 const terms=[row.name,row.desc,row.text,row.slug==='payment-system'?'重复扣款':''].filter(Boolean).join(' ').toLowerCase()
 const tokens=(row.slug||'').split('-')
 return q.toLowerCase().trim().split(/\s+/).every(k=>terms.includes(k)||tokens.some(t=>t.startsWith(k))||(row.slug||'').startsWith(k))
}
function filterTemplates(){
 const q=$('#filter').value.trim(),cat=$('.tabs [aria-pressed=true]').dataset.cat
 const items=templates.filter(t=>match(t,q)&&(q||cat==='all'||t.cat===cat))
 const supplements=(catalog.supplements||[]).filter(s=>match(s,q)&&(q||cat==='all'||s.cat===cat))
 $('#matches').innerHTML=tiles(items)||'<p>没有匹配的模板，试试「支付」或「RAG」。</p>'
 const section=$('#supplements')
 section.hidden=!supplements.length
 $('#supplementMatches').innerHTML=supplements.length?tiles(supplements):''
 $('#count').textContent=(q?'跨分类搜索 · ':'')+items.length+' 个模板'
}
function library(){
 return `<h1 class="title">架构模板</h1><label class="field">${icon('search')}<input type="search" id="filter" placeholder="跨分类搜索名称或关键词，如「支付 幂等」" aria-label="搜索架构模板"></label>
 <div class="tabs">${Object.entries(categories).map(([k,t])=>`<button data-cat="${k}" aria-pressed="${k==='all'}">${t}</button>`).join('')}<span id="count" role="status" aria-live="polite" aria-atomic="true"></span></div><div class="grid" id="matches"></div>
 <section class="supplements" id="supplements" aria-labelledby="supplementsTitle" hidden><h2 id="supplementsTitle">补充材料</h2><div class="grid" id="supplementMatches"></div></section>`
}
function learn(group){
 return `<h1 class="title">学习路线</h1><div class="lessons">${groups.map((g,i)=>`<details ${i===group?'open':''}><summary><span class="num">0${i+1}</span>${subjects[i]}<small>${g.length} 章</small>${icon('chevron-down')}</summary>${g.map(l=>openDoc(l.link,l.text)).join('')}</details>`).join('')}${topicGroup(group===groups.length)}</div>${commentsMarkup(true)}`
}
function topicGroup(open){
 const topics=catalog.topics
 return topics.length?`<details ${open?'open':''}><summary><span class="num">T</span>专题<small>${topics.length} 篇</small>${icon('chevron-down')}</summary>${topics.map(t=>openDoc(t.link,t.text)).join('')}</details>`:''
}
const dialog=$('dialog')
function nodeSheet(){
 const [name,glyph,role,why,cost]=nodes[focus]
 dialog.classList.add('sheet')
 dialog.setAttribute('aria-label',name)
 const info=page==='case'?$('#inspector').innerHTML:
  `<div class="inspectHead"><span class="badge">${icon(glyph,22)}</span><h3>${name}</h3></div><p>${role}</p><h4>为什么这样设计</h4><p>${why}</p><h4>代价与风险</h4><p>${cost}</p><a class="inline" href="${sceneUrl()}">进入完整推演 ${icon('arrow-right',17)}</a>`
 dialog.innerHTML=`<button class="tool" data-do="close" aria-label="关闭说明">${icon('x')}</button><div class="sheetBody">${info}</div>`
 dialog.showModal()
}

function search(){
 dialog.classList.remove('sheet');dialog.setAttribute('aria-label','目录搜索')
 dialog.innerHTML=`<div class="field">${icon('search')}<input id="query" placeholder="搜索目录：模板、教程、案例" aria-label="搜索目录：模板、教程、案例"><button class="tool" data-do="close" aria-label="关闭">${icon('x')}</button></div><div class="results"></div>
 <div class="searchHandoff">${icon('book-open',15)}<span>目录搜索只匹配标题与简介。</span><a href="${original('/tutorial/README')}">到文档页全文搜索${icon('arrow-up-right',14)}</a></div>`
 dialog.showModal();$('#query').focus();results()
}
function results(){
 const q=$('#query').value.trim()
 const pool=q?[...templates,...cases,...lessons,...catalog.topics,...catalog.supplements,...catalog.references]:[cases[0],lessons[0],...featuredTemplates]
 $('.results').innerHTML=pool.filter(t=>match(t,q)).map(t=>{
 const i=cases.indexOf(t),si=i>=0?caseScene(t):-1,lab=si>=0
 return `<a href="${lab?sceneUrl(si,1,''):doc(t.link)}"><small>${t.slug?'模板':i>=0?'案例':'教程'}</small>${t.name||t.text}${icon(lab?'arrow-right':'arrow-up-right',16)}</a>`
 }).join('')||'<p>目录中没有匹配项。正文关键词请用文档页的全文搜索。</p>'
}
const observer=new ResizeObserver(draw)
function render(){
 observer.disconnect();dialog.close()
 $('dialog.flowViewer[open]')?.close()
 resetReader()
 const [route,id,s,k]=location.hash.slice(1).split('/')
 if(route==='read' && openReader(id,s,k))return
 page=['case','templates','learn','cases'].includes(route)?route:'home'
 const sceneIndex=Number.isInteger(+id)&&+id>=0&&+id<scenes.length?+id:scenes.findIndex(s=>s.id===id)
 scene=sceneIndex>=0?sceneIndex:0
 if(page==='home')scene=0
 stage=page==='case'&&s==='0'?0:1
 focus=current().keys.includes(k)?k:current().focus
 choice=-1
 frame()
 $('main').className='container '+page
 $('main').innerHTML=page==='home'?home():page==='case'?casePage():page==='templates'?library():page==='learn'?learn(+id||0):`<h1 class="title">实战案例</h1><div class="rows">${caseList(6)}</div>`
 if($('#board')){board();observer.observe($('#board'))}
 if(page==='templates')filterTemplates()
 if(page==='learn')mountComments('/tutorial/README',{withAnnotations:true})
 else if(page==='case')mountComments(currentCase()?.link||'',{withAnnotations:true})
 else setCanonicalMetadata('')
 document.title=({home:'像架构师一样思考',case:scenes[scene].name,templates:'架构模板',learn:'学习路线',cases:'实战案例'})[page]+' · Awesome Architecture'
 window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a')
 const modified=e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(typeof e.button==='number'&&e.button!==0)
 if(e.target===dialog||(el?.tagName==='A'&&!modified))dialog.close()
 if(!el)return
 const d=el.dataset
 if(d.do==='theme'){
  document.documentElement.dataset.theme=theme()==='moon'?'dark':'light'
  try{localStorage.setItem('aa-theme',document.documentElement.dataset.theme)}catch{}
  el.innerHTML=icon(theme(),19)
  el.setAttribute('aria-label',themeLabel())
  el.setAttribute('aria-pressed',String(document.documentElement.dataset.theme==='dark'))
  syncCommentsTheme()
 }
 if(d.do==='annotate')toggleAnnotations(d.canonical)
 if(d.do==='search')search()
 if(d.do==='close')dialog.close()
 if(d.do==='menu'){
  const open=$('nav').classList.toggle('show')
  el.setAttribute('aria-expanded',open)
  if(open)$('nav a').focus()
 }
 if(d.do==='pause'){paused=!paused;draw();syncPause(el)}
 if(d.stage!==undefined){stage=+d.stage;focus=current().focus;board();$('[data-stage="'+stage+'"]').focus({preventScroll:true})}
 if(d.node){focus=d.node;showNode();if(matchMedia('(max-width:780px)').matches)nodeSheet()}
 if(d.cat){$$('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b===el));$('#filter').value='';filterTemplates()}
 if(d.option!==undefined){
  const s=scenes[scene]; choice=+d.option
  $$('[data-option]').forEach(b=>b.setAttribute('aria-pressed',b===el))
  $('#answer').innerHTML=`<b>${choice===s.best?'案例采用了这个方案':'这个方案的风险'}</b>${s.options[choice][1]}`
 }
 if(!modified&&el.closest('nav')){
  const nav=$('nav'),toggle=$('.mobile')
  const sameRoute=nav.classList.contains('show')&&matchMedia('(max-width:780px)').matches&&el.href===location.href
  nav.classList.remove('show')
  toggle.setAttribute('aria-expanded','false')
  if(sameRoute)toggle.focus()
 }
})
document.addEventListener('input',e=>{if(e.target.id==='filter')filterTemplates();if(e.target.id==='query')results()})
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!dialog.open&&!$('dialog.flowViewer[open]'))search()}
 // Enter that confirms IME text (Safari reports keyCode 229) is not a search.
 if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&e.target.id==='query')$('.results a')?.click()
 if(e.key==='Escape'&&!dialog.open&&$('nav').classList.contains('show')){
  const toggle=$('.mobile')
  $('nav').classList.remove('show')
  toggle.setAttribute('aria-expanded','false')
  toggle.focus()
 }
})
;(function restoreGiscusAuthReturn(){
 try{
  const u=new URL(location.href)
  const token=u.searchParams.get('giscus')
  if(!token)return
  localStorage.setItem('giscus-session',JSON.stringify(token))
  u.searchParams.delete('giscus')
  const savedHash=sessionStorage.getItem(GISCUS_RETURN_KEY)
  if(!u.hash&&savedHash)u.hash=savedHash
  history.replaceState(null,'',u.pathname+u.search+u.hash)
 }catch{}
})()
motion.addEventListener('change',e=>{if(e.matches&&!paused){paused=true;draw();syncPause()}})
window.addEventListener('hashchange',render)
render()
