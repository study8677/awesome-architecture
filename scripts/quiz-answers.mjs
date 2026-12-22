// Validates literal :answer indexes of <Quiz> against literal :options, per file.
function countLiteralOptions(src) {
  const body = src.trim()
  if (!body.startsWith('[') || !body.endsWith(']')) return null
  let count = 0
  let i = 1
  const end = body.length - 1
  while (i < end) {
    const ch = body[i]
    if (ch === "'" || ch === '"') {
      i++
      while (i < end && body[i] !== ch) i += body[i] === '\\' ? 2 : 1
      if (i >= end) return null
      count++
      i++
    } else if (ch === ',' || /\s/.test(ch)) {
      i++
    } else {
      return null
    }
  }
  return count
}

export function findQuizAnswerErrors(content, file) {
  const errors = []
  for (const tag of content.matchAll(/<Quiz\b[\s\S]*?\/>/g)) {
    const optionsMatch = tag[0].match(/:options="([^"]*)"/)
    const answerMatch = tag[0].match(/:answer="\s*(-?\d+)\s*"/)
    if (!optionsMatch || !answerMatch) continue
    const count = countLiteralOptions(optionsMatch[1])
    if (count === null) continue
    const answer = Number(answerMatch[1])
    if (answer < 0 || answer >= count) {
      const line = content.slice(0, tag.index).split('\n').length
      errors.push(`[Quiz Answer] ${file}:${line} :answer="${answer}" is out of range for ${count} option(s) (valid: 0-${count - 1})`)
    }
  }
  return errors
}
