# 文档图解

原文留在 Markdown，GitHub 和 llms.txt 可以直接使用。VitePress 在构建时根据文件名和原文指纹匹配图解。未匹配的代码块回退到原有渲染器。中文本地阅读页从构建产物读取图解，与主站共用样式和交互。

## 维护

1. 先维护 Markdown，再编辑对应的 `tutorial-a.mjs`、`tutorial-b.mjs`、`templates.mjs` 或 `cases.mjs`。第一章的两个定制示例在 `reports.mjs`。中英文图解分别核对各自的原文。
2. 每篇文章按全部围栏代码块从 0 编号，包含 SQL、引用段落内的围栏和不需要图解的示例。模板中每一对字符串对应一张图的中文和英文版。
3. 用英文分号分隔标题与各行，冒号前是可选的行标题。`>` 连接有顺序的节点，`|` 并列展示，`~` 后附解释。需要明确画出两条分支时，在行标题前加 `*`。正文中的标点使用全角形式以免与分隔符混淆。

```text
锁座与出票;受理:验证资格>预占座位~15 分钟>创建待支付订单;*支付结果:成功~确认并出票|超时未付~释放座位
```

4. 在仓库根目录运行 `node scripts/check-diagrams.mjs --list-raw` 查看保留的原文。增删或修改过围栏时，核对本篇之后所有索引和新内容，再用 `node scripts/check-diagrams.mjs --refresh` 同步指纹。仅修改图解文案不需要刷新。
5. 运行 `pnpm docs:check`、`pnpm exec vitepress build` 和 `node scripts/check-diagrams.mjs --dist`，检查图解数量、原文往返和交互入口。可用 `node .preview-v2/preview.mjs --build` 更新本地单文件预览，再用 `node .preview-v2/preview.mjs 4390` 启动本地阅读页。

图标来自 Lucide，许可见 `LUCIDE-LICENSE`。
