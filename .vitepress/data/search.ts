// Chinese is written without spaces, so MiniSearch's default tokenizer keeps a whole
// clause as one term and only its beginning can match. Split Han text into overlapping
// pairs instead; everything else is still split on whitespace and punctuation.
//
// VitePress also serializes this function into every page for the browser, so it must
// not reference anything outside its own body.
export function tokenizeSearch(text: string, field?: string): string[] {
  return text.split(/[\n\r\p{Z}\p{P}]+/u).flatMap((part) =>
    (part.match(/\p{Script=Han}+|\P{Script=Han}+/gu) || []).flatMap((run) => {
      const chars = [...run]
      if (chars.length < 2 || !/\p{Script=Han}/u.test(run)) return [run]
      const pairs = chars.map((char, i) => char + (chars[i + 1] || ''))
      // MiniSearch passes a field only while indexing. The last character is indexed on its
      // own so a one-character query can reach it, but in a longer query it would only add noise.
      return field ? pairs : pairs.slice(0, -1)
    }),
  )
}
