import assert from 'node:assert/strict'
import test from 'node:test'
import { findQuizAnswerErrors } from './quiz-answers.mjs'

const quiz = (answer) => `intro\n\n<Quiz\n  question="q"\n  :options="['a', 'b, c', 'it\\'s']"\n  :answer="${answer}"\n/>\n`

test('accepts first and last option indexes', () => {
  assert.deepEqual(findQuizAnswerErrors(quiz(0), 'f.md'), [])
  assert.deepEqual(findQuizAnswerErrors(quiz(2), 'f.md'), [])
})

test('rejects negative and count-equal indexes with file and line', () => {
  assert.match(findQuizAnswerErrors(quiz(3), 'en/f.md')[0], /en\/f\.md:3 .*out of range for 3/)
  assert.equal(findQuizAnswerErrors(quiz(-1), 'f.md').length, 1)
})

test('skips non-literal options or answers', () => {
  assert.deepEqual(findQuizAnswerErrors('<Quiz :options="opts" :answer="9" />', 'f.md'), [])
  assert.deepEqual(findQuizAnswerErrors(`<Quiz :options="['a']" :answer="n" />`, 'f.md'), [])
})
