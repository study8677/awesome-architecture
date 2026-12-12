// Pairs follow the fenced blocks in each template, with Chinese and English kept together.
const diagrams = {}
function template(slug, ...pairs) {
  diagrams[slug] = {}
  diagrams['en/' + slug] = {}
  pairs.forEach(([zh, en], index) => {
    diagrams[slug][index] = zh
    diagrams['en/' + slug][index] = en
  })
}

template('ai-agent-platform',
  ['自主任务的执行循环;调研竞品价格>编排器规划>沙箱执行工具>观察结果~未完成则重新规划;运行支撑:短期与长期记忆|检查点恢复|全程追踪;执行边界:高风险操作需人工审批|步数、费用或时间超限即停',
   'Agent execution loop;Research pricing>Plan next step>Run tool in sandbox>Observe result~Replan until complete;Support:Short and long memory|Checkpoints|Full trace;Limits:Human approval for irreversible actions|Step, time and cost caps'],
  ['查询华东销量并绘图;模型发起查询>沙箱返回季度销量>模型提出绘图请求>沙箱生成图表;停止条件:最多 10 步|费用上限 $0.5|超时 60 秒',
   'Chart East China sales;Request data>Query in sandbox>Plan chart>Run plot code and return image;Stop limits:10 steps|$0.50|60 seconds'],
  ['工单处理的固定流程;接收工单>分类>检索知识库;生成回复>人工审核>发送;流程固定时由模型处理指定环节，路径不确定时再考虑自主 Agent',
   'Ticket workflow;Receive>Classify>Search knowledge base;Draft reply>Human review>Send;Use predefined steps for predictable work and an autonomous agent when the path varies']
)

template('ai-chat-product',
  ['对话服务架构;请求接入:用户消息>接入网关~鉴权、配额、长连接>编排层~组装上下文并审核输入;可选依赖:会话历史|向量检索|工具沙箱~结果回填模型;模型推理:推理队列>连续批处理>GPU 推理~加载模型权重>SSE 逐步返回;收尾:输出审核|计量与记账',
   'Chat service architecture;Request:Message>Gateway~Auth, quotas, streams>Orchestrator~Build context and moderate input;Context:Chat history|Vector retrieval|Sandboxed tools~Return results to model;Inference:Queue>Continuous batching>GPU inference~Load weights>Stream via SSE;Finish:Moderate output|Meter tokens'],
  ['流式改写一段文字;鉴权并建 SSE 连接>拼接提示与会话历史>输入审核;合批推理>GPU 生成 token>网关逐个转发;结束后:输出审核|计量扣费|保存会话',
   'Stream a rewritten paragraph;Authenticate and open SSE>Assemble prompt and history>Check input;Batch requests>Generate on GPU>Stream tokens to client;After generation:Check output|Bill tokens|Save turn'],
  ['模型借助工具查询销量;用户提问>模型请求查询~华东区、第三季度>沙箱返回 1240 万元;回填提示>模型继续判断~需要时再次调用工具>流式回答',
   'Look up sales with tools;Ask about sales>Request query~East China, Q3>Sandbox returns ¥12.4M;Add result to prompt>Reassess~Call more tools if needed>Stream answer']
)

template('ai-gateway',
  ['统一模型接入;应用~统一地址与密钥>无状态网关~鉴权、配额、限流>路由与缓存;命中缓存~直接返回|未命中~按成本、延迟与健康度选择供应商，失败切换;返回路径:流式透传|异步记录用量、日志和费用',
   'Unified model access;Client~One endpoint and key>Stateless gateway~Auth, quotas, limits>Routing and cache;Cache hit~Return directly|Miss~Choose by cost, latency and health with failover;Output:Relay stream|Record usage, logs and charges asynchronously'],
  ['一次流式请求;检查密钥与配额>限流>查缓存~命中直接返回;未命中:选择健康上游>逐块透传 SSE>解析用量并异步记账',
   'One streaming request;Check key and quota>Rate limit>Check cache~Return on hit;On miss:Pick healthy upstream>Relay SSE chunks>Parse usage and bill asynchronously'],
  ['上游失败后的切换;429、5xx 或超时>切换供应商或密钥>指数退避重试;重试成功~照常返回|候选全部失败~向下游返回错误',
   'Upstream failover;429, 5xx or timeout>Switch provider or key>Retry with exponential backoff;Success~Return result|All options exhausted~Report error to client']
)

template('ai-native-organization',
  ['从愿景到交付的组织循环;负责人共识>业务目标与客户问题>价值流小队;共享上下文~目标、规格与任务|AI 执行~技能与多智能体协作|治理~权限、审批、评测与成本;交付产品变化>观察客户行动>复盘并更新规则与资产',
   'From vision to delivery;Align leadership>Define goals and customer problems>Assign value stream team;Shared context~Specs, tasks and traces|AI execution~Skills and workflows|Governance~Approvals, evaluation and cost;Ship changes>Observe customer actions>Update rules and assets']
)

template('automotive-ee',
  ['车载电子电气架构;云端车队平台与 OTA>TBox 远程网关>中央计算平台;隔离域:智驾~实时控制，按 ASIL 分级|座舱~安全仪表与娱乐隔离;车载以太网骨干>四个区域控制器>CAN / LIN 支线>传感器与执行器',
   'Vehicle electronics;Cloud services and OTA>TBox gateway>Central compute;Isolated domains:ADAS~Real time and ASIL isolation|Cockpit~Separate cluster and entertainment;Ethernet backbone>Four zonal controllers>CAN / LIN branches>Sensors and actuators'],
  ['制动信号的独立链路;踏板传感器>区域控制器~双通道采集>高优先级 CAN>制动控制器~毫秒级执行;智驾域同步获知接管，无需等待中央应用。跨区传输需要确定性网络。;传统制动~液压或机械主通路|纯线控~双冗余电子链路',
   'Independent braking path;Pedal sensor>Dual channel sampling>Priority CAN frame>Brake controller~Millisecond response;ADAS sees the takeover independently of central apps. Cross-zone links require deterministic networking.;Conventional~Hydraulic or mechanical path|Pure by-wire~Dual electronic redundancy'],
  ['整车 OTA 的一致升级;TBox 验签>备用分区断点下载>驻车、电量和用户确认>按依赖安装;全部自检成功~整体提交|任一失败~整批回滚',
   'Fleet software update;Verify signatures>Download to spare partitions>Park, check charge and confirm>Install in dependency order;All tests pass~Commit together|Any failure~Roll back all controllers'],
  ['影子模式验证新算法;OTA 下发~只观察不控车>对比实际驾驶与新决策>分歧片段上传>训练新版并再次下发',
   'Validate ADAS in shadow mode;Deploy observer only>Compare decisions with actual driving>Upload disagreements>Retrain and redeploy']
)

template('browser-extension',
  ['浏览器插件的信任边界;浏览器内:内容脚本~仅操作本页 DOM|后台脚本~共享状态与统一网络出口|弹窗~账户和设置;后台脚本>服务端 API~鉴权、限流>优惠券、商家规则与返现账本;采集管线验证优惠券后更新券库',
   'Browser extension boundaries;Browser:Content script~Page DOM only|Background~Shared state and network access|Popup~Account and settings;Background>Authenticated API~Rate limits>Coupons, rules and ledger;Ingestion verifies coupons before updating the store'],
  ['结账时自动试券;识别商家>后台请求候选券和规则>逐张试券并记录总价>应用最优券;下单后:记录归因>返现待结算>商家确认后可提现',
   'Apply the best coupon;Identify merchant>Fetch coupons and rules>Try codes and compare totals>Apply best discount;After purchase:Record attribution>Pending cashback>Release after confirmation'],
  ['输入框的改写建议;排除密码和敏感字段>仅传必要文本>后台转发至分析服务;显示行内建议>用户采纳>内容脚本更新 DOM',
   'Writing suggestions;Exclude sensitive fields>Send minimal text>Analyze via background service;Show suggestions>Get user acceptance>Update page DOM'],
  ['候选优惠券的验证;来源:活动页采集|用户提交|合作渠道;候选券池>校验有效期、门槛与地区;有效~入库供查询|失效~标记不可用|存疑~人工审核',
   'Verify candidate coupons;Sources:Promotions|User submissions|Partners;Candidate pool>Check expiry, minimum spend and region;Valid~Publish|Expired~Disable|Uncertain~Manual review']
)

template('claude-code',
  ['多端共享的行动循环;CLI、IDE、Web 或 SDK>加载项目指令与记忆>调用工具>检查测试和差异~失败则重试;执行约束:权限规则与模式|前后置钩子|Bash 系统沙箱;扩展与恢复:MCP 与插件|子代理独立执行并回传摘要|本地会话和检查点',
   'Shared action loop;CLI, IDE, Web or SDK>Load instructions and memory>Use tools>Check tests and diff~Retry within budget;Controls:Permission rules and mode|Hooks|OS sandbox for Bash;Extensions and state:MCP and plugins|Isolated subagents return summaries|Local sessions and checkpoints'],
  ['修复登录接口的间歇性错误;加载约定并定位代码>修复空指针>测试发现边界遗漏;查看失败堆栈>补齐处理与回归用例>测试通过~全程受轮次与预算限制',
   'Fix an intermittent login error;Read project context>Patch null handling>Find a failing edge case;Inspect trace>Add fix and regression test>Verify success within budget'],
  ['工具调用的权限边界;规则优先级:deny~直接拒绝>ask~请求确认>allow~规则许可;全局模式仍可阻止写入，前置钩子可再校验;批准的 Bash 命令>系统沙箱~限制文件与网络>执行后记录和检查',
   'Tool permission checks;Rule precedence:Deny~Reject>Ask~Confirm>Allow~Permit by rule;Global mode can still block writes. Pre-use hooks can apply additional checks.;Approved Bash command>OS sandbox~File and network limits>Log and verify'],
  ['长会话的上下文压缩;接近窗口上限>摘要早期对话>重载 CLAUDE.md;空间足够~继续执行|仍然超限~停止并报错;长期约束写入项目文件，避免随摘要丢失',
   'Compact a long session;Near context limit>Summarize history>Reload CLAUDE.md;Space available~Continue|Still full~Stop and report;Store durable constraints in project files to survive compression']
)

template('cloud-storage',
  ['按块同步文件;设备 A~监听修改并计算哈希>元数据服务~查询目录、版本与块清单>对象存储~按内容哈希保存缺失块;提交新版本>同步服务通知设备 B>设备 B 下载缺失块',
   'Block synchronization;Device A~Watch and hash changes>Metadata~Check versions and manifests>Object store~Save missing blocks by hash;Commit new version>Notify device B>Fetch missing blocks'],
  ['上传前先查重;切块得到 h1 到 h4>发现已有 h1、h3>只上传 h2、h4>保存完整块清单并递增版本',
   'Deduplicate before upload;Hash h1 to h4>Find h1 and h3>Upload h2 and h4 only>Commit manifest and increment version'],
  ['增量同步大文件;修改 1 GB 文件末尾>对比块哈希>仅上传变化的 1 至 2 个块',
   'Incremental sync;Edit the end of a 1 GB file>Compare block hashes>Upload only 1 or 2 changed blocks']
)

template('codex',
  ['本地与云端共用的内核;配置与项目指令>模型循环与工具调度>沙箱范围与审批策略;执行路径:本地 CLI / IDE~在系统沙箱配对开发|云端容器~异步检出、准备与测试;扩展与交付:MCP 双向调用|会话迁移|Git 提交或 PR',
   'Shared local and cloud core;Configuration and instructions>Model loop and tools>Sandbox and approval policy;Execution:Local CLI or IDE~OS sandbox|Cloud container~Checkout, setup and testing;Integration:MCP client or server|Task migration|Commit or pull request'],
  ['本地修复与回归测试;读取代码与 AGENTS.md>规划补丁>按策略审批;untrusted~变更前询问|on-request~越界时询问|never~在允许范围内执行;沙箱执行>检查输出和测试>失败则重新规划',
   'Local fix and regression test;Read code and AGENTS.md>Propose patch>Check approval policy;untrusted~Ask before changes|on-request~Ask at boundaries|never~Stay within constraints;Run in sandbox>Inspect results>Replan on failure'],
  ['云端依赖升级的两个阶段;准备:创建隔离容器>检出目标分支>联网准备依赖;执行:断网并移除准备阶段密钥>修改与测试>提交差异并开 PR>人工复核;示例中的容器状态最多缓存 12 小时',
   'Two phases of a cloud dependency upgrade;Setup:Create container>Check out branch>Prepare dependencies online;Execution:Disconnect and remove setup secrets>Edit and test>Create PR>Human review;The example caches container state for up to 12 hours']
)

template('collaborative-doc',
  ['协同文档的操作合并;各端本地编辑>WebSocket 发送操作>同文档路由至同一处理者;串行排序>OT 或 CRDT 合并>广播合并结果;持久化:追加操作日志|定期生成快照',
   'Merge document edits;Edit local copies>Send operations over WebSocket>Route each document to one handler;Serialize>Merge with OT or CRDT>Broadcast updates;Persistence:Append log|Periodic snapshots'],
  ['同一段文字的并发编辑;原文「你好世界」:A 插入「美丽的」|B 删除「好」;直接覆盖~丢失一方修改|OT 转换坐标~双方收敛到「你美丽的世界」',
   'Concurrent editing of Hello World;A inserts “beautiful ”|B deletes “World”;Last writer wins~One edit disappears|OT transforms positions~Both see “Hello beautiful ”'],
  ['断网后恢复协同;本地排队>重连后依次发送>服务端与并发操作合并排序>同步到所有副本',
   'Resume after disconnection;Queue offline edits>Replay on reconnect>Merge and order concurrent edits>Sync all copies']
)

template('ecommerce-platform',
  ['电商读写分流;用户>网关与 CDN~鉴权、限流、削峰;读路径:商品目录~多级缓存和预热|搜索引擎|推荐服务;写路径:购物车>结算与下单队列>Saga 协调~库存、促销、订单与支付;后续:履约与物流|支付对账',
   'Commerce read and write paths;Client>Gateway and CDN~Auth and traffic control;Reads:Catalog~Warm tiered caches|Search|Recommendations;Writes:Cart>Checkout and queue>Saga~Inventory, promotions, orders and payment;Follow-up:Fulfillment and delivery|Payment reconciliation'],
  ['从浏览到加购;首页请求>网关>目录服务>查 KV 缓存;命中~直接返回|未命中~查数据库并回填缓存;搜索与个性化推荐>选中商品>购物车暂存',
   'Browse and add to cart;Home page>Gateway>Catalog>Check KV cache;Hit~Return immediately|Miss~Read database and refill cache;Search and recommendations>Select item>Stage in cart'],
  ['下单 Saga 与逆向补偿;预扣库存>创建待支付订单>按唯一下单号幂等扣款>确认库存并履约;补偿路径:缺货~立即结束|建单失败~回补库存|支付失败或超时~取消订单并回补库存',
   'Checkout Saga and compensation;Reserve stock>Create pending order>Charge by unique order ID>Confirm stock and fulfill;Compensation:No stock~Stop|Creation failure~Release stock|Failed or timed out payment~Cancel and release stock'],
  ['百万人争抢千件商品;网关限流与排号>异步队列平滑流量>分段或排队扣减;成功~进入下单 Saga|售罄~快速返回',
   'One million buyers for 1,000 units;Throttle at gateway>Buffer with order queue>Segment or serialize stock updates;Reserved~Enter Saga|Sold out~Fail fast']
)

template('embedded-device',
  ['设备固件的分层;业务状态机>公共服务~升级、日志与电源>RTOS~调度与中断;硬件抽象层~统一外设接口>MCU、传感器与执行器;独立看门狗~失联复位|Flash 分区~引导、双固件和数据',
   'Firmware layers;Business state machine>Shared services~OTA, logs, power>RTOS~Tasks and interrupts;Hardware abstraction~Peripheral APIs>MCU, sensors and actuators;Watchdog~Independent reset|Flash~Boot, dual images and data'],
  ['传感器事件如何触发动作;传感器中断>ISR 读取并入队~快速返回>RTOS 唤醒任务>状态机转移并执行动作',
   'From sensor event to action;Interrupt>ISR reads and queues~Return promptly>RTOS wakes task>Update state and act'],
  ['双分区升级;接收签名清单>分块校验并写 B 区>验签通过后标记试启动>空闲且电量充足时重启;自检成功~提交 B 区|自检失败或崩溃~恢复 A 区',
   'Dual partition OTA;Receive signed manifest>Verify chunks into B>Verify signature and mark trial>Reboot while idle with enough power;Checks pass~Commit B|Failure or crash~Restore A'],
  ['省电采样循环;深睡>RTC 唤醒采样>攒够一批再发射>立即回到深睡',
   'Low power sampling;Deep sleep>RTC wake and sample>Transmit only at batch threshold>Return to sleep']
)

template('hermes',
  ['Hermes 的共享内核;入口:CLI|常驻网关|IDE 与 ACP|定时任务;组装提示>调用模型>工具循环~危险操作先审批>回复并存档;插件与终端~扩展执行|SQLite 与 FTS5~隔离会话、检索技能|记忆文件~沉淀用户偏好',
   'Hermes shared core;Entrypoints:CLI|Gateway|IDE via ACP|Scheduler;Build prompt>Call provider>Tool loop~Approve risky actions>Reply and persist;Plugins and terminals~Execution|SQLite and FTS5~Sessions and skills|Memory files~Preferences'],
  ['一条消息的往返;适配器归一化>鉴权与配对~未授权拒绝>按平台和用户取历史;注入人格与记忆>FTS5 检索技能>调用模型与工具~高风险先审批>原渠道回复并写回会话',
   'Message round trip;Normalize message>Check access and pairing~Deny unauthorized>Get scoped history;Load persona and memory>Search skills with FTS5>Use model and approved tools>Reply in channel and save'],
  ['从任务经验到技能;完成复杂任务>提炼技能文件>相似任务检索并加载>执行中修正并回写技能库',
   'Learn a reusable skill;Complete task>Save reusable steps>Retrieve for similar tasks>Refine and save improvements'],
  ['定时任务的独立执行;定时触发>创建无历史实例>注入指令和技能>自主执行;投递到指定渠道|更新下次运行时间',
   'Isolated scheduled job;Scheduler tick>Create fresh agent>Load instructions and skills>Run task;Deliver to channel|Update next run time']
)

template('industrial-edge',
  ['工业数据的分层处理;现场设备>协议适配~OPC UA、Modbus 等>边缘网关~统一测点;本地自治:实时规则与告警|时序缓存与补传|现场看板;边缘主动推送>受控边界>云端分析与预测维护',
   'Industrial edge layers;Field devices>Protocol adapters~OPC UA, Modbus>Edge gateway~Normalize points;Local autonomy:Rules and alarms|Time series buffer|Operator display;Outbound push>Controlled boundary>Cloud analytics and maintenance'],
  ['采集、过滤与补传;按点位轮询>过滤无变化读数>统一测点、值、质量与时间;本地规则~实时判断|时序缓存~攒批上报，断网后按序补传',
   'Acquisition and replay;Poll at safe intervals>Filter unchanged values>Normalize ID, value, quality and time;Local rules~Evaluate immediately|Buffer~Batch uploads and replay outages in order'],
  ['炉温超过阈值时的分工;实测 250 °C~阈值 240 °C>边缘规则命中>现场报警并通知操作员;PLC / SIS~独立安全联锁|云端~异步接收并事后分析，延迟不阻塞报警',
   'Temperature threshold crossing;250 °C reading~240 °C limit>Evaluate at edge>Alarm and notify operators;PLC / SIS~Independent safety interlock|Cloud~Asynchronous analysis without delaying alarms'],
  ['远程写入的审批边界;默认禁止写入>逐条审批>受控通道审计>边缘复核安全范围、状态和联锁;全部通过~允许写入|任一失败~拒绝并告警',
   'Remote write controls;Deny by default>Approve individually>Audit the channel>Verify safe range, state and interlocks at edge;All pass~Permit write|Any failure~Reject and alert']
)

template('inference-serving',
  ['推理服务的调度与执行;请求队列>调度器~每一步动态组批>GPU 执行引擎>流式返回 token;显存分配:模型权重~启动时从对象存储加载|KV 缓存~按页管理',
   'Inference scheduling;Request queue>Scheduler~Rebatch each step>GPU engine>Stream tokens;GPU memory:Weights~Load from object storage|KV cache~Paged allocation'],
  ['两种批处理的等待成本;静态批处理:凑齐 8 个请求>同步生成>等最慢请求完成~短请求占着空位;连续批处理:每步检查>已完成请求退出>立即补入新请求',
   'Batching and idle time;Static:Collect 8 requests>Generate together>Wait for slowest~Short requests leave idle slots;Continuous:Check each step>Remove finished requests>Admit replacements'],
  ['单个推理请求的生命周期;排队入批>预填充~分配 KV 页>解码~逐 token 回传>结束或达到上限~出批并释放页面',
   'Inference request lifecycle;Join batch>Prefill~Allocate KV pages>Decode~Stream each token>EOS or limit~Leave batch and free pages']
)

template('iot-platform',
  ['设备接入与分发;设备长连接>MQTT 网关~认证、心跳和主题授权>消息总线;并行消费:规则引擎~联动告警|设备影子~期望与实际状态|遥测管道~时序数据与冷归档;OTA 服务经接入层分批通知设备',
   'Device ingestion;Device connections>MQTT gateway~Auth, heartbeat and topic ACL>Message bus;Consumers:Rules~Actions and alarms|Shadow~Desired and reported state|Telemetry~Time series and archives;OTA service sends staged notifications via the gateway'],
  ['异步上报遥测数据;批量采样>向设备主题发布>校验 ACL 并转入总线~即刻响应;遥测管道~清洗后写时序库|规则引擎~温度超过 80 时告警并触发联动',
   'Asynchronous telemetry;Batch samples>Publish to device topic>Check ACL and enqueue~Acknowledge immediately;Pipeline~Clean and store readings|Rules~Trigger alerts and actions above 80'],
  ['通过设备影子设置温度;应用设置 26 °C>写入期望状态~立即确认受理;在线~推送变更并执行|休眠~唤醒后拉取差异并执行;设备回写实际状态>应用比较期望与实际值',
   'Set the temperature via a shadow;Set 26 °C>Write desired state~Acknowledge request;Online~Push change and apply|Asleep~Pull and apply difference after waking;Report state>Compare desired and reported values'],
  ['固件分批发布;按型号和版本选设备>1% 试点~下载并回报结果>观察成功率;达标 ≥ 99.5%~逐批放至 10%、50%、100%|失败超限~自动暂停;每批重新观察，离线设备唤醒后补收',
   'Staged firmware rollout;Target model and version>1% pilot~Download and report>Measure success;At least 99.5%~Advance to 10%, 50%, 100%|Excess failures~Pause;Check each cohort and notify offline devices on wake']
)

template('mobile-app',
  ['移动端的离线同步架构;本地写入:界面操作>状态管理>本地数据库~即时反馈;增量同步:待发队列>同步引擎~重试与合并>移动端 BFF~聚合与鉴权>云端权威数据~版本与冲突裁决;推送服务~唤醒拉取|对象存储~媒体文件',
   'Offline mobile sync;Local write:UI action>State management>Local database~Immediate feedback;Sync:Outbox>Sync engine~Retry and merge>Mobile BFF~Aggregate and authenticate>Cloud authority~Version and reconcile;Push~Wake for updates|Object storage~Media'],
  ['离线保存笔记;本地写入待同步记录>立即更新界面>后台排队>联网经 BFF 提交;成功~分配版本并标记同步|失败~留在队列重试',
   'Save a note offline;Write pending record>Update UI immediately>Queue in background>Submit via BFF when online;Success~Assign version and mark synced|Failure~Keep queued for retry'],
  ['跨设备合并变更;设备 B 更新>云端记录新版本>推送唤醒设备 A>按游标拉取增量;本地未修改~直接覆盖|双方都修改~解决冲突;合并后刷新本地状态与界面',
   'Cross-device updates;B edits>Cloud records version>Push wakes A>Fetch changes by cursor;Untouched locally~Overwrite|Edited on both~Resolve conflict;Refresh local state and UI after merging'],
  ['图片直传与引用同步;本地缩略图占位>排队断点上传>对象存储返回引用>同步引用;其他设备按需加载图片',
   'Upload and sync an image;Preview thumbnail>Queue resumable upload>Receive object key>Sync reference;Other devices fetch the image on demand']
)

template('notification-system',
  ['事件驱动的通知服务;接收业务事件>检查偏好与免打扰>渲染多语言模板>去重、限频与聚合;选择渠道>优先级队列~交易优先于营销>渠道适配器>跟踪回执与重试;渠道:站内信|移动推送|短信|邮件',
   'Event-driven notifications;Receive event>Check preferences and quiet hours>Render localized template>Deduplicate, limit and aggregate;Select channels>Prioritize transactions over marketing>Channel adapters>Track receipts and retry;Channels:Inbox|Push|SMS|Email'],
  ['订单已发货通知;检查物流订阅和时段>渲染发货文案>去重并高优先级入队;站内信~持久保存|FCM 推送~成功记录，失败重试或降级短信',
   'Order shipped;Check subscription and quiet hours>Render shipping notice>Deduplicate and enqueue with priority;Inbox~Store message|FCM~Track delivery, retry or fall back to SMS'],
  ['一分钟内收到 50 个赞;逐条推送~打扰用户 50 次|时间窗聚合~合并为一条点赞提醒',
   '50 likes in one minute;Immediate push~50 interruptions|Time window~One combined notification']
)

template('online-ticketing',
  ['抢票系统的准入控制;开售洪峰>虚拟等候室~排号、风控与限流>按容量发放令牌>原子扣减与锁座;*待支付订单:付款成功~出票|超时未付~座位恢复可售',
   'Admission control for ticket sales;Traffic spike>Waiting room~Queue and filter>Admit at capacity>Atomic reservation;*Pending order:Paid~Issue ticket|Timed out~Release seat'],
  ['从排队到出票;领取排队号>分批放行>原子扣减库存~不足则售罄>锁座并建单;10 分钟内付款~确认售出并出票|未按时付款~自动释放座位',
   'From queue to ticket;Take number>Admit in batches>Atomic decrement~Reject if sold out>Hold seat and create order;Paid within 10 minutes~Confirm and issue ticket|Unpaid at expiry~Release hold'],
  ['最后一张票的并发竞争;先查后扣:两个请求均读到 1>分别扣减>卖出 2 张;原子扣减:第一个请求扣至 0>第二个请求返回不足>只卖出 1 张',
   'Race for the last ticket;Read then write:Both see 1>Both decrement>Sell 2 tickets;Atomic decrement:First reaches zero>Second sees no stock>Sell 1 ticket']
)

template('openclaw',
  ['聊天渠道与常驻网关;多渠道消息>私信策略检查>Gateway 路由会话>可插拔 Agent 运行时;行动循环:组装提示>规划>受控工具执行>观察并决定下一步;运行支撑:记忆文件与技能|心跳与定时任务|权限、审批与沙箱;回复原会话并持久化记录',
   'Chat channels and resident gateway;Messages>Check DM policy>Route session>Agent runtime;Loop:Build prompt>Plan>Use approved tools>Observe and reassess;Support:Memory files and skills|Heartbeat and cron|Permissions, approval and sandbox;Stream to the original session and persist transcript'],
  ['整理并保存会议纪要;Telegram 消息>渠道鉴权>匹配独立会话>加载记忆和技能;模型提出写入>检查权限与审批>沙箱执行>回传结果并回复;会话记录自动落盘，长期记忆需显式写入',
   'Save meeting notes;Telegram message>Check DM access>Route isolated session>Load memory and skills;Propose file write>Check policy and approval>Run in sandbox>Return result and reply;Persist transcript automatically and update durable memory explicitly'],
  ['主会话的轻量巡检;约 30 分钟触发~OAuth 模式为 1 小时>读取 HEARTBEAT.md>仅注入到期任务;有任务~执行并回复|无任务~HEARTBEAT_OK;巡检不创建独立任务记录',
   'Heartbeat in the main session;Every 30 min~Hourly with OAuth>Read HEARTBEAT.md>Load only due work;Due~Execute and reply|Idle~HEARTBEAT_OK;No separate task record'],
  ['每日定时生成报告;持久化任务>每天 9 点独立唤醒>投递渠道或 webhook>保存可审计记录',
   'Scheduled daily report;Persist job>Wake isolated agent at 9 AM>Deliver to channel or webhook>Save audit record']
)

template('payment-system',
  ['支付编排与核对;支付网关~验签与卡号令牌化>幂等建单>风控与路由>渠道适配器;支付状态:成功~复式记账与通知|失败~记录结果|未知~主动查询;每日与外部渠道逐笔对账，差异进入自动或人工处理',
   'Payment orchestration;Verify and tokenize>Create idempotent order>Check risk and route>Channel adapter;Outcomes:Success~Post entries and notify|Failure~Record outcome|Unknown~Query provider;Reconcile against channel records daily and investigate differences'],
  ['从支付请求到记账;验签与令牌化>检查幂等键~重复请求复用结果>创建处理中支付单>风险检查;放行后:请求银行>确认成功>借记用户、贷记商户>异步通知商户与订阅方',
   'From payment to ledger;Verify and tokenize>Check key~Reuse previous result>Create processing order>Screen for fraud;If approved:Request bank payment>Confirm success>Debit user and credit merchant>Notify subscribers asynchronously'],
  ['银行响应超时;直接判失败~可能漏记实际扣款|保留未知状态~等待查询确认;查询银行>仍不确定则转入对账>以银行最终流水为准',
   'Bank response timeout;Assume failure~Risk missing a real debit|Keep unknown~Query provider;Check bank status>If unresolved, reconcile>Use final bank records']
)

template('rag-knowledge-base',
  ['知识库的离线与在线链路;离线建库:解析文档>切块>向量化>保存向量、来源与可选全文索引;在线问答:用户问题>向量和关键词召回>重排取前 K 项>模型依据片段生成带引用的答案',
   'Knowledge base pipelines;Offline:Parse documents>Chunk>Embed>Store vectors, sources and optional text index;Online:Query>Hybrid retrieval>Rerank top K>Generate answer with citations'],
  ['建立可追溯的索引;解析标题与表格>按语义分块并保留重叠>逐块向量化>连同原文与来源写入索引',
   'Index with provenance;Parse headings and tables>Split with semantic overlap>Embed each chunk>Index with text and source metadata'],
  ['检索退款期限;问题向量化>混合召回约 20 块>重排选 3 至 5 块;拼接指令、资料与问题>生成答案>引用政策文档第 3.2 节',
   'Look up the refund period;Embed question>Retrieve about 20 candidates>Rerank to 3–5 chunks;Combine instructions, evidence and query>Generate answer>Cite policy section 3.2']
)

template('realtime-chat',
  ['实时通信与离线信箱;发送端>长连接网关>消息服务~按会话编号并持久化>查询用户路由;在线~投递到接收端网关|离线~保存至信箱并推送唤醒;辅助服务:群组扇出|在线状态|媒体存储~只传引用',
   'Chat delivery;Sender>Persistent gateway>Sequence and store>Look up route;Online~Deliver via recipient gateway|Offline~Save to mailbox and send wake-up;Support:Group fan-out|Presence|Media references'],
  ['在线消息确认;网关 A 收取消息>分配会话序号并落库>路由到网关 C>推送接收方;收到确认~完成|未确认~重试，接收端按序号去重',
   'Acknowledge an online message;Gateway A>Assign sequence and persist>Route to gateway C>Push to recipient;ACK~Complete|Missing ACK~Retry and deduplicate by sequence'],
  ['离线后补齐消息;落库后发现离线>写入离线信箱>系统推送唤醒;重新连接网关 B>更新路由>按最大已收序号拉取>顺序展示',
   'Recover offline messages;Persist and detect offline>Write mailbox>Push wake-up;Reconnect to gateway B>Update route>Fetch beyond last sequence>Display in order'],
  ['群消息的两种扩散方式;分配群内序号>消息落库一次>查询群成员;小群~逐人投递，离线转信箱|万人群~共享消息流，成员按各自游标拉取',
   'Group message fan-out;Assign group sequence>Store once>Fetch membership;Small group~Push or write each mailbox|Large group~Shared stream with individual read cursors']
)

template('ride-hailing',
  ['网约车匹配与行程;司机上报位置~分区地理索引|乘客叫车~提供上车点;查附近车辆>按距离、ETA、评分排序>派单等待接单>创建行程;实时跟踪与 ETA 推送|异步轨迹存储|定价、支付与评价',
   'Ride matching;Drivers report location~Regional geo-index|Riders request pickup~Pickup coordinates;Find nearby cars>Rank by ETA, distance and rating>Dispatch and await acceptance>Create trip;Tracking and ETA|Sampled history|Pricing, payment and ratings'],
  ['高频位置上报;司机每 4 秒上报>位置服务接收坐标;实时路径~更新内存地理索引|历史路径~采样后异步写时序库',
   'Frequent location updates;Driver reports every 4 seconds>Location ingestion;Live~Update in-memory geo-index|History~Sample and store asynchronously'],
  ['从叫车到接单;获取上车坐标>查附近空闲司机>按路网 ETA、评分和顺路程度排序>推送派单;接受~建单并实时跟踪|超时~派给下一位司机',
   'Request and dispatch;Pickup coordinates>Find idle drivers>Rank by road ETA, rating and route>Dispatch;Accept~Create trip and track|Timeout~Try next driver']
)

template('robotics',
  ['机器人本体的自治闭环;云端调度~只传任务与状态>本地任务状态机~约 1 Hz;本体闭环:传感器融合~10 至 30 Hz>路径规划~约 10 Hz>实时控制~100 Hz 至 1 kHz;发布订阅中间件~支持录制回放|独立安全控制器~无需网络或主控即可制动',
   'Robot autonomy;Cloud dispatch~Tasks and status only>Local task state~About 1 Hz;Onboard loop:Sensor fusion~10–30 Hz>Planning~10 Hz>Control~100 Hz to 1 kHz;Pub/sub~Record and replay|Independent safety controller~Brake without network or main computer'],
  ['常规避让与紧急制动;常规路径:3 米外发现行人~30 Hz 更新地图>10 Hz 重规划>200 Hz 跟踪~全程少于 200 ms;近距紧急路径:安全传感器触发>独立控制器断力矩并抱闸',
   'Avoidance and emergency stop;Normal:Detect person at 3 m~30 Hz map>Replan at 10 Hz>Track at 200 Hz~Under 200 ms overall;Close range:Safety sensor triggers>Independent controller cuts torque and brakes'],
  ['断网时继续配送;云端派送取货任务>本地规划与避障>抵达并完成作业>电量低时回充;断网~缓存状态，继续当前任务|恢复~补报状态并恢复接单',
   'Delivery without connectivity;Cloud assigns pickup>Plan and avoid obstacles locally>Complete delivery>Recharge if low;Offline~Buffer status and finish task|Reconnected~Replay status and accept work'],
  ['复现转角卡死问题;导出传感器与状态记录>本地回放定位>修正规划参数>模拟 1000 次回归;通过后向 10 台试点设备发布>观察后扩大部署',
   'Reproduce a corner stall;Export sensor and state logs>Replay locally>Adjust planning parameters>Run 1,000 simulations;Pilot on 10 robots>Observe before fleet rollout']
)

template('search-engine',
  ['搜索引擎的两条路径;离线建索引:爬取文档>分词与归一化>建立倒排索引>分片和复制;在线查询:解析与纠错>跨分片召回>候选精排>返回有序结果',
   'Search engine pipelines;Offline:Crawl documents>Tokenize and normalize>Build inverted index>Shard and replicate;Online:Parse and correct query>Retrieve from shards>Rank candidates>Return results'],
  ['倒排索引如何记录文档;抓取「架构思维很重要」>提取「架构」「思维」「重要」>按词追加文档编号;架构~文档 7、12、99 等|思维~文档 3、7 等',
   'Build postings lists;Fetch document>Extract architectural and thinking>Append IDs by term;architectural~Docs 7, 12, 99 …|thinking~Docs 3, 7 …'],
  ['从关键词到前十条结果;分词和纠错>按分片取两词交集>对候选按相关性和新鲜度打分>合并分片并返回前 10 条',
   'From keywords to top ten;Parse and correct>Intersect postings per shard>Score by relevance and freshness>Merge shard rankings for top 10']
)

template('social-feed',
  ['信息流的混合扩散;发布:网关鉴权>持久化正文>查询关注图>普通作者推送内容 ID;读取:读取时间线>合并大 V 最新动态>批量取正文与媒体>打分排序;旁路:对象存储与 CDN 分发媒体|通知服务处理关注、提及与点赞',
   'Hybrid feed distribution;Publish:Authenticate>Persist content>Query follower graph>Push IDs for regular authors;Read:Fetch timeline>Merge celebrity posts>Load content and media>Rank;Side paths:Object storage and CDN|Social notifications'],
  ['普通用户写入时扩散;发文服务保存正文>查出 800 位粉丝>异步写入 800 份内容 ID>粉丝刷新即见',
   'Fan-out on write;Persist post>Look up 800 followers>Async ID writes to 800 inboxes>Ready on refresh'],
  ['刷新时合并两种来源;候选来源:收件箱中最新 N 条 ID|实时拉取所关注大 V 的新帖;合并候选>批量取正文和媒体>按时间或推荐分排序>返回一屏',
   'Merge on refresh;Candidates:Latest N inbox IDs|Recent posts pulled from followed celebrities;Merge>Batch fetch content and media>Sort by time or score>Return page'],
  ['大 V 发文的写放大;逐人推送~一次发文触发 5000 万次收件箱写入|混合扩散~只写个人时间线，粉丝刷新时拉取合并',
   'Celebrity fan-out;Push to all~50 million inbox writes per post|Hybrid~Write one author timeline and merge on follower refresh']
)

template('standard-web-app',
  ['无状态应用的读写架构;动态请求:负载均衡>应用实例~表现、业务与数据层>先查 KV 缓存>未命中再查库~可增加读副本;异步任务:应用入队>后台进程>写库或调用外部服务;静态资源~CDN 就近分发|用户附件~对象存储作为 CDN 源站',
   'Stateless web architecture;Dynamic requests:Load balancer>Three-tier app instances>Check KV cache>Read database on miss~Optional replicas;Background work:Enqueue>Worker>Write or call service;Static assets~Serve from CDN|Uploads~Object store as origin'],
  ['一次页面读取;负载均衡>应用实例>查询缓存;命中~直接复用数据|未命中~查库后回填缓存;组织业务数据>渲染页面或 JSON>返回用户',
   'Page read;Balance load>App instance>Check cache;Hit~Reuse data|Miss~Read database and fill cache;Compose data>Render page or JSON>Return response'],
  ['提交写入时的先后顺序;校验输入与权限>事务写库>失效相关缓存;可选旁路~邮件、审计与报表入队|主请求~无需等待后台任务完成',
   'Write ordering;Validate input and access>Commit database transaction>Invalidate affected cache;Optional queue~Email, audit and reports|Main request~Return without waiting for workers']
)

template('system-prompt-architecture',
  ['提示词的分层组织示例;用户消息与偏好>L0 基础设施~预算与元数据>L1 行为约束~优先级与安全边界>L2 记忆~个性化;L3 执行环境~技能、文件与沙箱>L4 检索~来源与引用合规>L5 工具注册~选择与参数>L6 运行时~配置与交付',
   'Example prompt layers;Request and preferences>L0 Infrastructure~Budget and metadata>L1 Behavior~Priorities and safeguards>L2 Memory~Preferences;L3 Environment~Skills and files>L4 Retrieval~Source and citation policy>L5 Registry~Tools and schemas>L6 Runtime~Configuration and delivery'],
  ['带近期报道的政策短文;判断请求与风格偏好>选择内联短文>检索最新报道>核查引用限制并标注来源',
   'Policy essay with recent reporting;Check request and style>Choose inline format>Retrieve recent reports>Check quotation constraints and attribute sources'],
  ['文件与内联回答的选择;长篇博客~供外部发布，准备独立文件|策略思路~供会话阅读，直接内联回答;文件路径:按格式选择技能>写入草稿>复制到交付目录',
   'File or inline response;Long blog post~Prepare a standalone file|Strategy ideas~Answer inline;File delivery:Select format-specific skills>Draft>Copy to output directory'],
  ['跨工具处理会议纪要;在 Drive 检索>读取纪要>整理摘要>按授权发送至 Slack;全程遵守权限和引用限制，内部资料足够时无需外部搜索',
   'Meeting notes across tools;Search Drive>Read notes>Summarize>Send to Slack with permission;Respect permissions and source restrictions. Skip web search when internal material suffices.']
)

template('url-shortener',
  ['短链读写分离;少量创建:校验 URL>分配唯一 ID>Base62 编码>持久化映射;大量跳转:查 KV 缓存>未命中才查主存储并回填>返回 301 或 302;点击事件异步入队，统计不阻塞跳转',
   'Short URL read and write paths;Create:Validate URL>Allocate ID>Encode Base62>Store mapping;Redirect:Check KV cache>Fetch and refill on miss>Return 301 or 302;Queue click analytics asynchronously'],
  ['生成短链接;校验长链接与黑名单>申请全局唯一 ID>Base62 编码并存储映射>返回短链接',
   'Create a short URL;Validate and check blocklist>Allocate unique ID>Encode Base62 and save mapping>Return link'],
  ['点击后快速跳转;读取缓存:命中~得到原始地址|未命中~查库并回填;主流程~返回 302 和目标地址|统计旁路~异步投递点击事件',
   'Redirect a click;Cache lookup:Hit~Use original URL|Miss~Fetch and refill;Response~302 with target location|Analytics~Queue click event asynchronously']
)

template('vector-database',
  ['向量索引与近邻查询;写入:向量和元数据>构建 HNSW 或 IVF 索引>分片与复制~以内存为主，可落盘;查询:向量及过滤条件>ANN 近邻搜索>元数据过滤>返回前 K 条',
   'Vector indexing and search;Write:Vectors and metadata>Build HNSW or IVF>Shard and replicate~Memory or disk;Query:Vector and filters>ANN search>Filter metadata>Return top K'],
  ['写入一个向量;接收向量和来源信息>加入 ANN 索引~如建立 HNSW 邻接关系>按 ID 或随机分片>复制到副本',
   'Insert a vector;Receive vector and provenance>Update ANN index~Link HNSW neighbors>Shard by ID or randomly>Replicate'],
  ['按类别筛选近邻;传入查询向量与科技类别>沿 ANN 索引找到候选>保留科技类别>返回前 K 项及元数据',
   'Filter nearest neighbors;Query vector and technology category>Find ANN candidates>Keep technology results>Return top K with metadata']
)

template('video-streaming',
  ['视频的生产与播放;生产:源片入库>转码队列>弹性并行转码~多码率分片>保存分片与清单;分发:获取清单>按带宽选择码率>CDN 就近取片~未命中才回源>逐段调整清晰度',
   'Video processing and playback;Ingest:Store source>Queue jobs>Scale parallel transcoding~Multiple renditions>Store segments and manifest;Playback:Get manifest>Choose bitrate>Fetch from CDN~Origin on miss>Adapt each segment'],
  ['源片上传后何时可播;保存母带>转码任务入队~立即回复处理中>每 4 至 10 秒切片>并行生成多档清晰度;生成清单>写回对象存储>可选 CDN 预热>标记可播',
   'When an upload becomes playable;Save master>Enqueue and acknowledge>Split into 4–10 s segments>Encode multiple renditions;Generate manifest>Save outputs>Optionally warm CDN>Mark playable'],
  ['自适应码率播放;获取清单>估算 5 Mbps~先选 720p>就近请求分片;命中~边缘返回|未命中~回源并缓存;首段开播并预取>逐段重估带宽~升至 20 Mbps 可选 1080p，下降可切 480p',
   'Adaptive bitrate playback;Fetch manifest>Estimate 5 Mbps~Start at 720p>Request nearby segment;Hit~Serve from edge|Miss~Fetch origin and cache;Play and prefetch>Reassess each segment~1080p at 20 Mbps or 480p when slower'],
  ['直播的实时链路;主播推流>实时接入与切片>边转码边推送 CDN>观众数秒后拉流;点播可提前转码，直播必须在很短的窗口内持续分发',
   'Live streaming;Broadcaster>Ingest and segment>Transcode and push to CDN>Viewers pull seconds later;On-demand video can be prepared in advance. Live segments have a tight delivery window.']
)

export default diagrams
