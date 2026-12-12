import icons from './icons.json' with {type: 'json'}
import { reportExample } from './reports.mjs'

function escape(str) {
  return str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'",'&#39;')
}

function icon(key, size = 18) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>`
}

// Icons decorate an explicitly authored label. They never determine graph edges.
const glyphs = [
  [/超时未付|未付款|过期未付|不足|失败|拒绝|风险|故障|丢失|错误|崩溃|危险|failure|failed|risk|denied|outage|error|^timed out$|^timeout$|insufficient/i, 'circle-alert'],
  [/编排|调度|流程|orchestrat|schedul|workflow/i, 'workflow'],
  [/入队|队列|等候室|排队|queue|waiting room/i, 'list-ordered'],
  [/批处理|合批|合并|归并|batch|merge/i, 'layers'],
  [/\bSSE\b|流式|推流|stream(ing)?\b/i, 'radio'],
  [/历史|history/i, 'history'],
  [/前端|页面|网页|浏览器|CDN|入口|\bapp\b|browser|front.end|page|portal/i, 'monitor'],
  [/令牌|密钥|幂等键|\bkey\b|token\b/i, 'key-round'],
  [/锁座|预占|锁定|\block|reserv|hold seat/i, 'lock-keyhole'],
  [/出票|票务|选票|ticket|seat selection/i, 'ticket-check'],
  [/GPU|CPU|计算|设备|处理器|worker|compute|processor|hardware/i, 'cpu'],
  [/读取|查找|查询|搜索|检索|search|query|retrieve|lookup/i, 'search'],
  [/收件箱|邮件|outbox|inbox|e?mail/i, 'send'],
  [/应用层|模块|module/i,'box'],
  [/上下文|分层|context|layers/i,'layers'],
  [/超时|限时|延时|延迟|时钟|到期|timeout|latency|expiry|clock/i, 'timer'],
  [/成功|通过|完成|签收|确认|^paid$|success|complete|confirm|\back\b/i, 'circle-check'],
  [/安全|校验|授权|身份|权限|审批|鉴权|隔离|验证|认证|审核|租户|security|review|approv|auth(?:oriz|entic)|permission|access|tenant|verify|validat/i, 'shield-check'],
  [/支付|扣款|扣费|账|积分|payment|billing|charge|credits|ledger/i, 'credit-card'],
  [/数据库|索引|主库|写库|落库|入库|持久化|存储|副本|分片|数据层|store|storage|database|index|\bdb\b|persist|shard|sql|replica/i, 'database'],
  [/缓存|内存|cache|redis|memory/i, 'zap'],
  [/重试|补偿|同步|恢复|更新|循环|重放|rollback|retry|sync|replay|loop|recovery/i, 'refresh-cw'],
  [/搜索|查找|查询|检索|召回|读取|定位|查看|search|lookup|retriev|query|read\b|inspect/i, 'search'],
  [/模型|推理|生成|智能体|大脑|\bAI\b|agent|model|llm|generat/i, 'brain-circuit'],
  [/用户|客户|成员|团队|工程师|人员|用户端|user|client|member|team|engineer|human/i, 'users-round'],
  [/事件|消息|聊天|回复|回答|chat|message|event|answer/i, 'messages-square'],
  [/通知|推送|告警|alert|notif|push/i, 'bell'],
  [/网关|路由|网络|代理|负载|gateway|rout|network|proxy|balanc/i, 'route'],
  [/服务|集群|单体|容器|部署|节点|service|cluster|monolith|server|deploy/i, 'server'],
  [/队列|任务|排队|queue|job|task/i, 'list-ordered'],
  [/发送|请求|发布|提交|request|post|send|publish/i, 'send'],
  [/文件|文档|报告|文本|内容|记录|日志|file|document|report|content|log\b/i, 'file-text'],
  [/代码|脚本|命令|工具|执行|code|script|command|tool|run\b/i, 'terminal'],
  [/指标|评估|测量|统计|评测|监控|metric|eval|monitor/i, 'activity'],
  [/订单|清单|计划|order|checklist|plan/i,'clipboard-list'],
  [/返回|return|response/i,'undo-2'],
]
function nodeGlyph(label) {
  return glyphs.find(([re])=>re.test(label))?.[1]
}

// A semicolon starts a row, a colon labels it, ">" orders steps and "|"
// juxtaposes independent paths. Never infer direction from character art.
export function parseDiagram(spec) {
  const [title, ...lines] = spec.split(';').map(s=>s.trim())
  if (!title || !lines.length) throw Error('Incomplete diagram: '+spec)
  const rows = lines.map(input=>{
    const branch = input.startsWith('*')
    const line = branch ? input.slice(1) : input
    const label = line.match(/^([^:~|>]+):/)?.[1] || ''
    const content = label ? line.slice(label.length+1) : line
    if (content.includes('|') && content.includes('>')) throw Error('Mixed connectors: '+line)
    const nodes = content.split(/[|>]/).map(value=>{
      const [name, note, ...extra] = value.split('~').map(s=>s.trim())
      if (!name || extra.length) throw Error('Invalid node: '+value)
      return {name,note}
    })
    if (branch && (!label || !content.includes('|') || nodes.length!==2)) throw Error('Invalid fork: '+line)
    return {label, nodes, branch, sequence:content.includes('>')}
  })
  return {title,rows}
}

function renderRows(rows) {
  return rows.map(({label,nodes,sequence,branch},i)=>{
    if (!label && nodes.length === 1 && !nodes[0].note) {
      return `<div class="flowHint">${icon('lightbulb',16)}<span>${escape(nodes[0].name)}</span></div>`
    }
    const compact = nodes.length>=4 || nodes.some(n=>n.name.length>18)
    const group = sequence?'flowSeries':'flowParallel'
    const numbered = sequence && nodes.every(n=>!nodeGlyph(n.name))
    const cards = nodes.map(({name,note},j)=>{
      const glyph = nodeGlyph(name)
      const symbol = numbered ? String(j+1).padStart(2,'0') : icon(glyph||'box',17)
      const tone = glyph==='circle-alert'?' caution':glyph==='circle-check'?' positive':''
      return `<div class="flowItem${tone}"><span aria-hidden="true">${symbol}</span><div><b>${escape(name)}</b>${note?`<small>${escape(note)}</small>`:''}</div></div>`
    }).join(sequence ? icon('move-right',21) : '')
    const head=label?`<div class="flowLabel">${escape(label)}</div>`:''
    const fork = branch ? '<div class="flowFork" aria-hidden="true"><i></i><i></i></div>':''
    return `<div class="flowRow tone${i%3}${branch?' flowBranch':''}">${head}${fork}<div class="${group} count${nodes.length}${compact?' compact':''}">${cards}</div></div>`
  }).join('')
}

export function renderDiagram(spec, source, slot, en) {
  const custom = spec === 'sync-report' || spec === 'async-report'
  const id = custom ? spec : 'diagram-'+(slot+1)
  const {title,rows} = custom ? {title:spec==='sync-report'?'同步生成报告':'异步生成报告'} : parseDiagram(spec)
  const view = custom ? reportExample(spec==='async-report',icon) : renderRows(rows)
  const copy = en?'Copy original':'复制原文'
  const zoom = en?'Enlarge diagram':'放大图解'
  return `<figure v-pre class="reportFlow vp-raw" id="${id}" lang="${en?'en':'zh-CN'}">
    <figcaption><strong>${icon('workflow')}${escape(title)}</strong>
      <div class="flowModes" role="group" aria-label="${escape(title)}${en?' view':'展示方式'}">
        <button type="button" aria-pressed="true" data-flow="graph">${en?'Diagram':'流程图'}</button>
        <button type="button" aria-pressed="false" data-flow="text">${en?'Source':'原文'}</button>
      </div>
      <button type="button" class="flowCopy" data-flow="copy" title="${copy}" aria-label="${copy}">${icon('clipboard-list',17)}</button>
      <button type="button" class="flowCopy" data-flow="zoom" title="${zoom}" aria-label="${zoom}">${icon('maximize-2',16)}</button>
    </figcaption>
    <div class="flowGraphic">${view}</div>
    <pre tabindex="0" class="flowOriginal" hidden>${escape(source.replace(/\n$/,''))}</pre>
    <span class="flowStatus" role="status"></span>
  </figure>\n`
}
