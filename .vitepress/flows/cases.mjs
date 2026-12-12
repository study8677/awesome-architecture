// Case walkthroughs. Keep the quantitative assumptions and literal schemas as text.
export default {
  'stararena-ticketing': {
    0: '小型演出的购票链路;用户~网页或 App>票务单体~管理座位、订单和回调>关系型数据库~保存座位与订单;支付:票务单体>第三方支付~支付宝、微信支付或 Stripe>回调确认',
    2: '普通下单的五个动作;购买:点击抢票>检查库存>创建订单;履约:发起支付>收到支付回调>出票',
    3: '支付后再扣票;创建订单>支付成功>扣减库存>出票',
    4: '下单时直接扣票;创建订单~立即扣减正式库存>等待用户支付',
    5: '先锁座，再确认是否出票;取得资格>预占座位~保留 15 分钟>创建订单~待支付;*处理结果:支付成功~确认库存，正式出票|超时未付~释放座位，恢复可售',
    6: '单体直连支付的处理顺序;请求:用户下单>票务单体~查座位、扣库存>创建订单>发起支付;回调:收到支付结果>更新订单>出票',
    7: '热门演唱会的限流与履约;准入:CDN 活动页~分担静态流量>虚拟等候室~按容量发放令牌>选票入口~验令牌、限流和防刷;交易:库存服务~锁座、确认、释放>订单状态机~待支付或已支付>第三方支付~回调或主动查单;*处理结果:超时未付~关闭订单并释放|付款成功~确认库存并出票;核对:订单、支付与出票记录>对账与补偿任务',
    8: '从开售到电子票;准入:打开活动页~CDN 加载静态资源>进入等候室~晚 8 点开售>领取一次性令牌;锁座:校验资格与令牌>预占库存~15 分钟>创建待支付订单;出票:第三方支付~幂等处理回调>确认库存>生成电子票>三方对账',
    9: '未支付订单如何释放座位;锁座成功>等待 15 分钟~没有支付成功事件>校验待支付状态;释放:关闭订单>释放座位>回到可售池或下一轮放票池',
    10: '支付回调与超时任务的状态约束;超时任务:仅待支付>已关闭;支付成功回调:待支付或支付确认中>已支付;每次变更都校验版本号或当前状态'
  },
  'en/stararena-ticketing': {
    0: 'Ticketing for small events;Web or app>Ticketing monolith~Seats, orders and callbacks>Relational database~Seats and orders;Payment:Monolith>External provider>Payment callback',
    2: 'A regular purchase;Buy:Click buy>Check inventory>Create order;Fulfil:Start payment>Receive callback>Issue ticket',
    3: 'Deduct after payment;Create order>Take payment>Deduct inventory>Issue ticket',
    4: 'Deduct at order creation;Create order~Deduct inventory now>Wait for payment',
    5: 'Reserve before issuing a ticket;Admit buyer>Hold seat~15 minutes>Create pending order;*Outcomes:Payment succeeds~Confirm seat and issue ticket|Payment times out~Release seat for resale',
    6: 'Direct checkout in the monolith;Request:Select seat>Deduct inventory>Create order>Start payment;Callback:Receive result>Update order>Issue ticket',
    7: 'Admission and fulfilment at peak demand;Entry:CDN event page~Serve static assets>Waiting room~Pace token issuance>Seat selection~Verify token and rate limits;Purchase:Inventory~Hold, confirm or release>Order state~Pending or paid>Payment provider~Callback or status check;*Outcomes:Timeout~Close and release|Paid~Confirm and issue ticket;Recovery:Orders, payments and tickets>Reconcile and compensate',
    8: 'From ticket launch to delivery;Admission:Load event page~CDN>Join queue~8 pm>Receive single-use token;Reserve:Verify token and eligibility>Hold inventory~15 minutes>Create pending order;Fulfil:Pay~Idempotent callback>Confirm seat>Issue e-ticket>Reconcile records',
    9: 'Release an unpaid reservation;Hold seat>Wait 15 minutes~No payment success>Verify pending status;Release:Close order>Release seat>Return to inventory or next sale',
    10: 'Competing transitions;Timeout:Pending payment only>Closed;Payment callback:Pending or confirming payment>Paid;Check the version or current state on every transition'
  },
  'patchdesk-saas': {
    0: '工单系统的起步架构;浏览器或移动端>单体应用~租户、权限、工单、评论、审计;数据与任务:主数据库~工单和业务状态|后台队列~邮件与报表任务',
    2: '最简单的工单更新;读取工单>变更状态>写入评论>发送通知',
    8: '邮件阻塞主请求;用户请求>工单接口~读写工单表>同步发邮件~必须等到渠道返回>响应用户',
    9: '模块化单体的业务边界;入口:浏览器或移动端>认证与租户上下文~限流>角色权限检查;写入:工单与评论>时间线和 Outbox~同时保留审计记录>主库~强制租户隔离;后台任务队列:通知~邮件或站内消息|读模型~更新搜索索引与报表',
    10: '创建工单时的事务边界;请求:提交新工单>认证~用户和租户>校验创建权限;同一事务:写入工单~带 tenant_id>追加时间线~记录操作人>写入 Outbox~通知和索引事件;提交后:用户立即看到成功|后台发送通知|异步更新搜索索引'
  },
  'en/patchdesk-saas': {
    0: 'First version of the ticket desk;Browser or mobile>Monolith~Tenants, permissions, tickets, comments and audit;Persistence and jobs:Primary database~Ticket state|Background queue~Mail and reports',
    2: 'Update a ticket;Read ticket>Change status>Write comment>Send notification',
    8: 'Synchronous mail blocks the response;User request>Ticket API~Read and write tickets>Send mail~Wait for provider>Respond',
    9: 'Boundaries in the modular monolith;Entry:Browser or mobile>Authentication~Tenant context and rate limits>Role checks;Writes:Tickets and comments>Timeline and outbox~Keep an audit trail>Primary database~Enforce tenant isolation;Background queue:Notify~Email or in-app|Read models~Search and reports',
    10: 'Transaction boundary for a new ticket;Request:Submit ticket>Authenticate~User and tenant>Check permission;One transaction:Insert ticket~Include tenant_id>Append event~Record actor>Write outbox~Notification and index work;After commit:Respond immediately|Send notifications|Refresh search index'
  },
  'documind-rag': {
    0: '从文档入库到带引用的回答;离线:解析与清洗>切块并附权限>向量化>知识索引~向量、关键词、元数据;在线:鉴权>检索与重排>组装上下文并生成>核验引用后回答',
    2: '最短的检索问答链路;用户提问>向量检索>取回文档片段>模型生成答案',
    3: '离线准备证据，在线回答问题;离线:解析文档>切块>附权限元数据>向量与关键词索引;在线:提问与鉴权>检索与重排>组装证据>生成答案;验证:核对引用>记录评测数据',
    4: '将全文放进上下文;用户问题、完整手册和政策全文>大模型',
    5: '只按语义检索;问题向量>向量库~最相近的 K 个片段>大模型',
    6: '混合检索如何组合证据;并行召回:向量检索~查语义相近的段落|关键词检索~匹配精确用词;融合:合并候选>重排>选取前 K 个证据块;回答:模型生成>核验引用',
    7: '企业折扣的审批依据;识别实体:客户和集团|合同和产品线|地区和销售负责人;关系查询:客户与所属集团>合同>适用条款>审批规则;验证:检索条款原文>结合关系与文档引用回答',
    8: '基础向量问答;问题向量化>取最相近的 5 段>拼入提示词>模型作答',
    9: '企业知识库的检索架构;入库:解析或 OCR>清洗与结构化切块>附加访问权限>向量化与关系抽取;存储与索引:原始文件及版本|向量与关键词~保留段落权限|关系图谱~实体和边;检索:鉴权与改写>可选图谱扩展>权限过滤与混合召回>重排证据;输出:组装证据>生成与引用核验>记录日志~返回引用或拒答',
    10: '查询企业版退款规则;准备:身份认证~确定文档范围>查询改写~补全企业版、合同等关键词;召回:向量匹配政策|关键词匹配退款与取消;筛选:合并去重并过滤权限>重排~选出 5–8 个片段>组装证据~保留来源和版本;*回答:有依据~生成并核对引用 ID|依据不足~明确拒答;记录检索结果、引用、成本、延迟和反馈'
  },
  'en/documind-rag': {
    0: 'From source documents to cited answers;Offline:Parse and clean>Chunk with access rules>Embed>Index~Vectors, keywords, metadata;Online:Authorize>Retrieve and rerank>Assemble and generate>Check citations',
    2: 'Basic retrieval and generation;Ask a question>Vector search>Retrieve snippets>Generate answer',
    3: 'Prepare evidence offline and answer online;Offline:Parse>Chunk>Add permissions>Index vectors and keywords;Online:Authorize>Retrieve and rerank>Assemble evidence>Generate;Verify:Check citations>Record evaluation data',
    4: 'Full documents in the prompt;Question, entire manual and policy>Language model',
    5: 'Semantic retrieval only;Query vector>Top K vector matches>Language model',
    6: 'Hybrid evidence retrieval;Parallel recall:Vector search~Semantic matches|Keyword search~Exact terms;Combine:Merge candidates>Rerank>Select top K chunks;Answer:Generate response>Check citations',
    7: 'Eligibility for an enterprise discount;Entities:Customer and group|Contract and product line|Region and sales owner;Graph query:Customer group>Contract>Applicable clauses>Approval rules;Verify:Retrieve original clauses>Answer using relationships and citations',
    8: 'A simple vector pipeline;Embed question>Top 5 matches>Add to prompt>Generate response',
    9: 'Enterprise knowledge architecture;Ingest:Parse or OCR>Clean and chunk>Add access rules>Embed and extract relations;Storage:Versioned files|Vector and keyword indexes~Chunk permissions|Graph~Entities and edges;Query:Authorize and rewrite>Optional graph expansion>Filter and retrieve>Rerank;Answer:Assemble evidence>Generate and verify citations>Log results~Cite or decline',
    10: 'A question about enterprise refunds;Prepare:Authenticate~Limit document scope>Rewrite query~Policy and contract terms;Recall:Semantic policy matches|Exact refund and cancellation terms;Select:Deduplicate and filter permissions>Rerank~Keep 5–8 chunks>Assemble evidence~Source and version;*Result:Sufficient evidence~Generate and verify IDs|Insufficient evidence~Decline to answer;Record retrieval, citations, cost, latency and feedback'
  },
  'codepilot-agent': {
    0:'编码任务的执行边界;受理:工程师提交任务>任务服务~记录目标、仓库、分支和预算;执行:编排器制订计划>网关与沙箱~检查权限、限制网络>读写代码与测试~根据结果调整;审查:提交差异、测试结果和轨迹>人工复核',
    2:'一次生成与测试;提交需求>生成代码>执行测试>返回结果',
    3:'人来执行修改;粘贴代码与日志>模型提出建议>工程师修改并测试',
    4:'缺少权限边界的风险;读取仓库>修改文件>任意执行命令和联网>直接提交',
    5:'一次受控的工具调用;模型申请调用>权限网关~允许、询问或拒绝>获批后在沙箱执行>返回观察结果;全程记录轨迹、检查点与预算',
    6:'本地补丁验证;用户发起任务>模型生成补丁>本地运行命令>用户查看结果',
    7:'编码 Agent 的控制与执行;任务入口:用户、CI 或定时任务>记录目标与约束~仓库、分支、权限和预算>编排器~优先使用固定工作流;执行依据:上下文构建器~仓库地图、规则和记忆|任务状态~轨迹、差异、检查点和预算;调用路径:计划>工具网关~限制路径、网络与资源>审批通过后沙箱执行>结果回到编排器;质量控制:高风险动作与最终变更由人审核|评测平台验证模型和策略升级',
    8:'修复计费模块的失败测试;准备:限定工作区~25 步、30 分钟>加载规则与失败日志>定位失败原因;执行:只读搜索>保存检查点~修改退款模块>隔离运行测试~限制资源和网络;检查:读失败栈~补充幂等边界>单测与回归测试通过>展示差异和证据>人工批准后提交',
    9:'长任务如何压缩上下文;窗口将满>汇总目标与约束~保留差异、问题和证据>重载规则与权限;剩余预算:8 步、10 分钟~禁止联网>继续执行>触及限制时停止并报告'
  },
  'en/codepilot-agent': {
    0:'Boundaries of a coding task;Intake:Engineer submits task>Task service~Goal, repo, branch and budget;Run:Plan>Gateway and sandbox~Check permissions and network>Inspect, patch and test~Adjust to results;Review:Diff, tests and trace>Human review',
    2:'One generation and test pass;Submit task>Generate code>Run tests>Return result',
    3:'Human executes the change;Paste code and logs>Model gives advice>Engineer edits and tests',
    4:'Risk of unrestricted access;Read repository>Edit files>Run commands and access network>Commit directly',
    5:'A controlled tool call;Propose action>Gateway~Allow, ask or deny>Sandbox if approved>Return observation;Track trace, checkpoints and budget throughout',
    6:'Local patch verification;Submit task>Generate patch>Run local command>Inspect result',
    7:'Coding agent control and execution;Intake:User, CI or schedule>Record goal and limits~Repo, branch, access and budget>Orchestrator~Prefer fixed workflows;Inputs:Context builder~Repo map, rules and memory|Task state~Trace, diff, checkpoints and budget;Loop:Plan>Tool gateway~Path and network limits>Approved sandbox run>Return observations;Quality:Human review for high-risk actions and final diff|Eval suite for model and policy upgrades',
    8:'Repairing a billing test;Prepare:Workspace only~25 steps, 30 minutes>Load rules and logs>Find failing code;Run:Read-only search>Checkpoint and edit~Refund module>Isolated tests~Resource and network limits;Review:Fix idempotency edge case>Pass regression tests>Present diff and evidence>Human approval before commit',
    9:'Compacting a long task;Context nearly full>Summarize goals and limits~Keep diff, issues and evidence>Reload policy;Remaining budget:8 steps, 10 minutes~No network>Continue work>Stop and report at limit'
  },
  'feedstream-content': {
    0:'内容发布与首页读取;发布:用户发文>内容服务~作者、可见性和审核状态>内容存储;读取:查询关注列表>拉取近期内容>排序返回;媒体:图片与视频>对象存储>CDN',
    2:'刷新首页时按需查询;刷新首页>获取关注列表>查找近况>排序返回',
    3:'内容系统的五类职责;内容权威层~保存正文、媒体、审核与可见性;分发层~时间线与推拉策略|排序层~召回、排序、去重和多样性;媒体层~转码、存储与 CDN|安全层~审核、下架、风控与过滤',
    4:'读时拉取;刷新首页>查找关注对象>拉取最近内容>合并排序',
    5:'写时推送;作者发文>查询粉丝列表>把内容 ID 写入粉丝收件箱',
    6:'按作者规模混合分发;发布策略:普通创作者~推入粉丝收件箱|大 V~只写作者流;刷新首页:读收件箱>补拉大 V 新内容>合并排序',
    7:'从主库和源站直接读取;发文:发布内容>写入 posts 表;刷新:获取关注列表>查询 posts 表>返回;播放:请求视频>源站文件地址',
    8:'内容流与媒体分发;发布:写入正文与元数据>保存权威副本~可见性和审核状态;媒体:上传>转码>对象存储>CDN;分发:普通作者~写入粉丝收件箱|大 V~写作者流，读取时再拉取|搜索与推荐~召回与排序特征;读取:合并候选>回填正文>过滤可见性>排序、去重与多样化',
    9:'普通创作者的 800 个粉丝;发布:保存图文~记录审核状态>查询粉丝>异步写入 800 个收件箱;刷新:读最新内容 ID>批量回填正文、计数和媒体>排序去重>展示首页',
    10:'大 V 发布热门视频;准备:上传源文件>异步转码~生成多档分片和清单>审核通过;分发:只写作者流>粉丝刷新时拉取>合并排序~按分数展示;播放:预热热门分片>优先读 CDN>未命中时合并回源请求'
  },
  'en/feedstream-content': {
    0:'Publishing and reading the feed;Publish:Create post>Content service~Author, visibility and moderation>Content store;Read:Load follows>Fetch recent posts>Rank and return;Media:Images and video>Object storage>CDN',
    2:'Fetch on home refresh;Refresh>Load follows>Fetch recent posts>Sort and return',
    3:'Five responsibilities;Content authority~Post body, media, moderation and visibility;Distribution~Timelines and fan-out policy|Ranking~Recall, rank, deduplication and diversity;Media~Transcode, store and serve|Safety~Moderation, takedowns and filtering',
    4:'Fan-out on read;Refresh>Load followed accounts>Fetch recent posts>Merge and rank',
    5:'Fan-out on write;Publish>Load followers>Write post ID to each inbox',
    6:'Hybrid distribution by audience size;Publish:Regular creators~Push to inboxes|Top creators~Write only to author stream;Refresh:Load inbox>Pull top creators’ posts>Merge and rank',
    7:'Direct reads from storage;Publish:Create content>Write posts table;Refresh:Load follows>Query posts>Return;Playback:Request video>Origin file URL',
    8:'Content and media distribution;Publish:Post and metadata>Authoritative copy~Visibility and moderation;Media:Upload>Transcode>Object storage>CDN;Distribution:Regular authors~Push to inboxes|Top creators~Pull on read|Search and recommendations~Candidates and features;Read:Merge candidates>Hydrate posts>Filter visibility>Rank and diversify',
    9:'A creator with 800 followers;Publish:Save post and status>Load followers>Write 800 inboxes asynchronously;Refresh:Read post IDs>Load body, counts and media>Rank and deduplicate>Display feed',
    10:'A popular creator posts a video;Prepare:Upload original>Transcode asynchronously~Segments and manifest>Approve content;Distribute:Write author stream only>Pull on refresh>Merge and rank;Play:Prewarm popular segments>Read from CDN>Coalesce origin requests on misses'
  },
  'syncroom-collaboration': {
    0:'实时协作的三条路径;接入:浏览器与移动端>WebSocket 网关~心跳和连接管理>协作后端;消息:分配序号>持久化>投递与离线补齐;协同编辑:合并操作>写入日志>广播变化;旁路:在线状态与通知~异步处理',
    2:'最简协作模型;聊天:发送消息>服务端转发>其他人显示;文档:编辑内容>保存最新文本>其他人刷新',
    3:'三种实时数据的不同约束;聊天消息~有序追加、去重和补齐|协作文档~合并编辑并收敛|在线状态~轻量、过期和降级',
    4:'轮询与全量覆盖;消息:客户端每隔 3 秒>拉取新消息;文档:保存全文>最后一次写入覆盖旧版本',
    5:'依赖本地时钟的广播;客户端发消息>网关广播>按本地时间或到达顺序展示',
    6:'先持久化，再投递;写入:发送消息>分配 room_seq>持久化;*投递:在线~推送给客户端|离线~保留读取位点;客户端:确认收到>按序号去重与排序',
    7:'把全文覆盖换成操作合并;发送插入操作~在位置 10 插入文字>服务端或 CRDT 合并>各客户端收敛',
    8:'简单广播与全文保存的边界;聊天:发消息>网关广播>客户端显示;纪要:编辑内容>保存全文>旧版本被覆盖',
    9:'协作系统的连接与持久化;连接:多端客户端>长连接网关~心跳和双向推送;核心服务:消息服务~序号与确认|文档服务~合并操作;持久化:消息存储|操作日志与快照;旁路:路由表~用户到网关|在线状态与通知~过期、队列与限频',
    10:'断线后怎样补齐消息;初次发送:A 发送>写入 1042 号消息>网关 7 推送给 B;确认丢失:重试投递>客户端按 ID 与序号去重;断线两分钟后:携带位点 1042 重连>补齐 1043–1050>同步未读位点',
    11:'两人同时编辑一份纪要;版本 v10:A 在标题后插入结论|B 删除旧结论;合并:路由到同一处理者>按文档串行合并~OT 或 CRDT>分配序号并写日志;版本 v11:广播合并操作>各客户端收敛>定期保存快照'
  },
  'en/syncroom-collaboration': {
    0:'Three realtime paths;Entry:Browser and mobile>WebSocket gateway~Heartbeat and connections>Backend;Messages:Assign sequence>Persist>Deliver and catch up;Editing:Merge operations>Log operations>Broadcast;Background:Presence and notifications~Asynchronous',
    2:'Simplest collaboration model;Chat:Send message>Relay on server>Display on clients;Document:Edit>Save full text>Refresh other clients',
    3:'Three kinds of realtime data;Messages~Append, order and deduplicate|Documents~Merge changes and converge|Presence~Lightweight and expiring',
    4:'Polling and full overwrites;Messages:Every three seconds>Fetch new messages;Document:Save all text>Last writer overwrites',
    5:'Ordering by client clocks;Send message>Gateway broadcast>Display by local or arrival time',
    6:'Persist before delivery;Write:Send>Assign room_seq>Persist;*Delivery:Online~Push to client|Offline~Keep cursor;Client:Acknowledge>Deduplicate and sort by sequence',
    7:'Merge edits instead of overwriting;Send insert~Text at position 10>Merge on server or CRDT>Clients converge',
    8:'Simple broadcast and full saves;Chat:Send>Broadcast>Display;Notes:Edit>Save full text>Overwrite prior version',
    9:'Connections and storage in a collaboration system;Entry:Clients>Long-lived gateway~Heartbeat and two-way push;Core:Message service~Sequence and ack|Document service~Merge edits;Storage:Message store|Operation log and snapshots;Side paths:Routing table~User to gateway|Presence and notifications~Expiry and rate limits',
    10:'Message recovery after a disconnect;Send:A sends>Persist message 1042>Gateway 7 delivers to B;Lost ack:Retry delivery>Deduplicate by ID and sequence;Two minutes later:Reconnect with cursor 1042>Fetch 1043–1050>Sync unread cursor',
    11:'Concurrent edits to meeting notes;Version 10:A inserts a conclusion|B removes the old conclusion;Merge:Route to one handler>Merge per document~OT or CRDT>Assign sequence and log;Version 11:Broadcast merged edits>Clients converge>Save periodic snapshot'
  }
}
