// <Quiz> 字面量答案下标检查的纯函数，供 scripts/check-docs.mjs 与单元测试共用。

// 读一个 HTML 属性值（"..." 或 '...'，属性值里没有转义），返回 [值, 结束位置]。
function readAttrValue(src, i) {
  const quote = src[i]
  if (quote !== '"' && quote !== "'") {
    const m = src.slice(i).match(/^[^\s>]+/)
    return m ? [m[0], i + m[0].length] : ['', i]
  }
  const end = src.indexOf(quote, i + 1)
  if (end === -1) return [null, src.length]
  return [src.slice(i + 1, end), end + 1]
}

// 解析 <Quiz 后面的属性，直到 > 或 />；返回 { attrs, end }。
function readAttrs(src, i) {
  const attrs = new Map()
  while (i < src.length) {
    const ws = src.slice(i).match(/^\s*/)[0]
    i += ws.length
    if (src.startsWith('/>', i)) return { attrs, end: i + 2 }
    if (src[i] === '>') return { attrs, end: i + 1 }
    const name = src.slice(i).match(/^[^\s=/>]+/)
    if (!name) {
      i++
      continue
    }
    i += name[0].length
    let value = ''
    const eq = src.slice(i).match(/^\s*=\s*/)
    if (eq) {
      ;[value, i] = readAttrValue(src, i + eq[0].length)
      if (value === null) break
    }
    attrs.set(name[0], value)
  }
  return { attrs, end: src.length }
}

// 只认由字符串字面量组成的数组，比如 ['a', "b, c"]；其余表达式一律返回 null，不去求值。
export function literalOptionCount(expr) {
  let i = 0
  const skip = () => {
    while (i < expr.length && /\s/.test(expr[i])) i++
  }
  skip()
  if (expr[i] !== '[') return null
  i++
  let count = 0
  for (;;) {
    skip()
    if (expr[i] === ']') break
    const quote = expr[i]
    if (quote !== "'" && quote !== '"') return null
    i++
    while (i < expr.length && expr[i] !== quote) {
      if (expr[i] === '\\') i++
      if (expr[i] === '\n') return null
      i++
    }
    if (i >= expr.length) return null
    i++
    count++
    skip()
    if (expr[i] === ',') {
      i++
      continue
    }
    if (expr[i] !== ']') return null
    break
  }
  i++
  skip()
  return i === expr.length ? count : null
}

// 返回答案下标越界的 <Quiz>：{ line, answer, count }，line 从 1 开始。
// 只有 :options 是字面量数组且 :answer 是整数字面量时才检查。
export function quizAnswerErrors(markdown) {
  const problems = []
  const re = /<Quiz\b/g
  let m
  while ((m = re.exec(markdown))) {
    const { attrs, end } = readAttrs(markdown, m.index + m[0].length)
    re.lastIndex = end
    if (!attrs.has(':options') || !attrs.has(':answer')) continue
    const count = literalOptionCount(attrs.get(':options'))
    const answer = attrs.get(':answer').trim()
    if (count === null || !/^-?\d+$/.test(answer)) continue
    const index = Number(answer)
    if (index < 0 || index >= count) {
      const line = markdown.slice(0, m.index).split('\n').length
      problems.push({ line, answer: index, count })
    }
  }
  return problems
}
