// 模板结构检查的纯函数，供 scripts/check-docs.mjs 与单元测试共用。

// 剥离围栏代码块（``` 或 ~~~），让示例里的 "## 7. Example" 不再被当成真实章节标题。
// 规则对齐 CommonMark：开栏最多缩进 3 个空格；反引号围栏的 info string 不能含反引号；
// 闭栏需与开栏同字符且长度不短于开栏；未闭合的围栏延续到文末。
export function stripFencedCode(markdown) {
  const kept = []
  let fence = null
  for (const line of markdown.split(/\r?\n/)) {
    if (fence) {
      const close = line.match(/^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$/)
      if (close && close[1][0] === fence.char && close[1].length >= fence.length) {
        fence = null
      }
      continue
    }
    const open = line.match(/^[ \t]{0,3}(`{3,}|~{3,})(.*)$/)
    if (open && (open[1][0] === '~' || !open[2].includes('`'))) {
      fence = { char: open[1][0], length: open[1].length }
      continue
    }
    kept.push(line)
  }
  return kept.join('\n')
}

// 返回模板缺失的章节编号：1–13 为编号章节，14 为参考原型（兼容 "## 14." 与 "## Reference" 等变体）。
export function missingTemplateSections(markdown) {
  const prose = stripFencedCode(markdown)
  const missing = []
  for (let i = 1; i <= 13; i++) {
    const re = new RegExp(`^##\\s+${i}\\.`, 'm')
    if (!re.test(prose)) missing.push(i)
  }
  if (!/^##\s+(?:14\.\s*)?(?:参考原型|Reference)/im.test(prose)) {
    missing.push(14)
  }
  return missing
}
