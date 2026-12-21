# 贡献指南

感谢你想让这个「架构知识库」变得更好!无论是加模板、补真实案例,还是翻译,都非常欢迎。

## 你可以贡献什么

- 🗺️ **新的架构模板**(最受欢迎)
- 📚 教程的改进、纠错、**补充真实案例**
- 🌍 **英文译文的校对与打磨**(全站 31 个模板已中英双语,欢迎改进译文质量)
- ✏️ 修正错误、改进措辞

## 加一个新模板

1. 复制 [`templates/_TEMPLATE.md`](templates/_TEMPLATE.md) 到 `templates/<your-system>/README.md`。
2. 把 **14 段**逐一填满。**铁律:只讲架构,不讲语言 / 框架 / 具体库。** 一旦你写下「用 XX 语言的 YY 库」,就停下来问自己:这是架构决策,还是实现细节?
3. **图一律用 ASCII**(纯文本、到处能看、永不失效)。
4. 第 14 段「参考原型」必须给**真实、查证过**的链接(官方开源仓库 / 工程博客 / 论文)——**绝不编造或凭记忆猜 URL**。
5. 用同一个目录名(slug)创建英文对应文件 `en/templates/<your-system>/README.md`。保持中英文模板的 14 段结构一致;若使用 `<Quiz>` 或 `<DecisionCard>`,两边的组件数量也要一致。
6. 在 [`templates/README.md`](templates/README.md)、[`en/templates/README.md`](en/templates/README.md) 和根 README(中英)的清单表里各加一行。
7. 在 [`.vitepress/data/catalog.ts`](.vitepress/data/catalog.ts) 的 `TEMPLATE_CATALOG` 中新增一项,使用相同的 slug,选择合适的分类和图标,并填写 `zh`、`en` 的名称和简介。该清单同时驱动中英侧边栏和架构探索器,无需分别修改两处的配置。

> 验收标准:**一个没接触过这个领域的工程师,读完你的模板,能讲清「这类系统为什么这么设计、会死在哪」。**

## 本地预览

建议使用与 CI 相同的 Node 22 和 pnpm 10。先确认本地版本,再按 lockfile 安装依赖:

```bash
node --version    # v22.x
pnpm --version    # 10.x
pnpm install --frozen-lockfile
pnpm docs:dev     # 本地起交互站,边写边看
pnpm docs:check   # 检查中英文件、组件和模板结构的一致性,以及英文站内链接
pnpm docs:build   # 构建——会【严格检查死链】,必须通过
```

## 提 PR

- 一个 PR 聚焦一件事;标题说清你改了什么。
- **确保 `pnpm docs:check` 和 `pnpm docs:build` 都通过** —— CI 也会自动检查。
- 中文为主;每个设计都要能回答「**为什么**」和「**代价是什么**」。

## 配套

把知识变成 AI 引导 skill 的搭档仓库:[architecture-copilot](https://github.com/study8677/architecture-copilot)。
