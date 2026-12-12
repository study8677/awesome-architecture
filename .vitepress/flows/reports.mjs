// Chapter 1 has two bespoke views of the same transaction boundary.
export function reportExample(asyncFlow,icon){
 const step=(glyph,title,detail)=>`<div class="flowStep"><span>${icon(glyph,19)}</span><div><b>${title}</b><small>${detail}</small></div></div>`
 const chain=steps=>`<div class="flowChain">${steps.map(x=>step(...x)).join(icon('move-right',23))}</div>`
 const phase=(title,timing)=>`<div class="flowPhase"><b>${title}</b><span>${icon('clock',14)}${timing}</span></div>`
 const asyncView=`
  <div class="flowBand">
   ${phase('前台受理','目标 50 ms 内响应')}
   ${chain([['send','提交请求','携带幂等键'],['database','预占 10 积分','同时将任务入队'],['ticket-check','返回任务号','202 + job_id']])}
   <div class="flowWatch">${icon('refresh-cw',15)}客户端通过 SSE 接收进度，或每 2 秒查询一次任务状态。</div>
  </div>
  <div class="flowBand workerBand">
   ${phase('后台生成','模型调用超时 25 s')}
   <div class="flowWorker">${icon('cpu',21)}<div><b>Worker 取出任务，调用大模型</b><small>最多并发 20 个任务，等待模型时不占用数据库事务。</small></div></div>
   <div class="flowFork" aria-hidden="true"><i></i><i></i></div>
   <div class="flowResults">
    <div class="flowResult">${icon('circle-check',19)}<div><b>成功，结算积分</b><small>保存报告，确认扣除 10 积分。</small><span>DONE · SETTLED</span></div></div>
    <div class="flowResult failure">${icon('undo-2',19)}<div><b>失败，退回积分</b><small>写入冲正流水，退回 10 积分。</small><span>FAILED · RELEASED</span></div></div>
   </div>
  </div>`
 const syncView=`<div class="flowBand syncBand">
   ${phase('一次请求，一个事务','模型调用耗时 8–20 s')}
   ${chain([['database','开启事务','检查积分 ≥ 10'],['brain-circuit','等待大模型','持续占用数据库连接'],['file-text','扣分并保存报告','提交事务后返回']])}
   <div class="flowWatch">${icon('circle-alert',16)}模型返回前，数据库连接一直被占用。并发请求多时，其他操作也要排队。</div>
 </div>`
 const asyncNotes=[
  ['受理请求','客户端调用 <code>POST /api/reports/jobs</code>，用 <code>idempotency_key</code> 标识同一次提交。'],
  ['短事务','在 5–20 ms 内校验余额，向 <code>credit_ledger</code> 写入 −10（PENDING），向 <code>report_jobs</code> 写入 QUEUED。提交后释放连接。'],
  ['后台执行','Worker 从队列领取任务，在事务外调用模型并限流。示例设置为 <code>max_concurrency=20</code>。'],
  ['完成任务','成功时用短事务写入 <code>report_contents</code>，更新任务与积分流水。失败时用短事务记录 +10 的冲正流水并标记任务失败。']
 ]
 const syncNotes=[
  ['开启事务','调用 <code>POST /api/reports/generate</code> 后，在事务内读取 <code>users.credits</code>，确认余额不少于 10。'],
  ['等待响应','外部模型单次成本约 ¥0.4。若调用耗时 15 秒，数据库连接也要被占用至少 15 秒。'],
  ['提交结果','从 <code>users.credits</code> 扣除 10 积分，在 <code>reports</code> 写入约 50 KB 的报告正文，提交后返回。']
 ]
 const notes=asyncFlow?asyncNotes:syncNotes
 return (asyncFlow?asyncView:syncView)+`<details><summary>${icon('braces',16)}技术细节${icon('chevron-down',16)}</summary>
    <dl>${notes.map(([term,note])=>`<dt>${term}</dt><dd>${note}</dd>`).join('')}</dl>
   </details>`
}
