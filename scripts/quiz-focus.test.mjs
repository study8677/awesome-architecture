import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'

const source = readFileSync(new URL('../.vitepress/theme/components/Quiz.vue', import.meta.url), 'utf8')
const template = source.match(/<template>([\s\S]*?)<\/template>/)?.[1] || ''
const script = source.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)?.[1] || ''

assert.match(template, /role="status" aria-live="polite"/)
assert.match(template, /:disabled="answered"/)
assert.match(template, /@click="choose\(i\)"/)

const executableScript = stripTypeScriptTypes(script.replace(/^import .*$/gm, ''), { mode: 'strip' })
const createQuiz = new Function(
  'ref',
  'computed',
  'nextTick',
  'defineProps',
  'useData',
  `${executableScript}\nreturn { choose, reset, picked, answered, quizRoot, resultText, resetLabel }`,
)

function createPage() {
  const body = { tagName: 'BODY' }
  let activeElement = body
  let currentProps
  let currentLang

  const ref = value => ({ value })
  const computed = getter => ({ get value() { return getter() } })
  const nextTick = () => Promise.resolve()
  const defineProps = () => currentProps
  const useData = () => ({ lang: ref(currentLang) })

  function mount({ lang, props }) {
    currentLang = lang
    currentProps = props
    const quiz = createQuiz(ref, computed, nextTick, defineProps, useData)

    const options = props.options.map((text, index) => ({
      index,
      text,
      get disabled() { return quiz.answered.value },
      focus() { activeElement = this },
    }))
    const retry = {
      get disabled() { return false },
      focus() { activeElement = this },
    }
    quiz.quizRoot.value = {
      querySelector(selector) {
        if (selector === '.quiz-reset') return quiz.answered.value ? retry : null
        if (selector === '.quiz-opt:not(:disabled)') return options.find(option => !option.disabled) ?? null
        return null
      },
    }

    async function activate(index, key) {
      assert.ok(key === 'Enter' || key === ' ', `expected Enter or Space, got ${key}`)
      options[index].focus()
      await quiz.choose(index)
      if (activeElement.disabled) activeElement = body
    }

    return { ...quiz, props, options, retry, activate }
  }

  return {
    mount,
    get activeElement() { return activeElement },
    get body() { return body },
  }
}

const quizzes = {
  zh: {
    question: '哪个方案更适合高并发写入？',
    options: ['单机数据库', '分片并异步合并', '同步跨库事务'],
    answer: 1,
    explanation: '分片降低单库压力，异步合并避免写入放大。',
  },
  en: {
    question: 'Which approach handles high write throughput best?',
    options: ['One monolith database', 'Shard and merge asynchronously', 'Synchronous cross-shard transactions'],
    answer: 1,
    explanation: 'Sharding reduces load per database while asynchronous merges avoid write amplification.',
  },
}

for (const [lang, correct] of [['zh', true], ['zh', false], ['en', true], ['en', false]]) {
  for (const key of ['Enter', ' ']) {
    test(`${lang} ${correct ? 'correct' : 'incorrect'} answer via ${key === ' ' ? 'Space' : key} keeps focus inside the active quiz`, async () => {
      const page = createPage()
      const target = page.mount({ lang: lang === 'zh' ? 'zh-CN' : 'en-US', props: lang === 'zh' ? quizzes.zh : quizzes.en })
      const other = page.mount({ lang: lang === 'zh' ? 'en-US' : 'zh-CN', props: lang === 'zh' ? quizzes.en : quizzes.zh })
      const props = target.props
      const selected = correct ? props.answer : (props.answer + 1) % props.options.length

      await target.activate(selected, key)

      assert.equal(target.answered.value, true)
      assert.equal(target.picked.value, selected)
      assert.equal(target.options.every(option => option.disabled), true)
      assert.equal(page.activeElement, target.retry, 'focus lands on Retry in the answered quiz')
      assert.equal(other.answered.value, false)
      assert.notEqual(page.activeElement, other.retry)

      const expected = lang === 'zh'
        ? (correct ? '✅ 答对了!' : '❌ 再想想——正确答案是 B')
        : (correct ? '✅ Correct!' : '❌ Try again — the correct answer is B')
      assert.equal(target.resultText.value, expected)
      assert.equal(target.resetLabel.value, lang === 'zh' ? '重做这题' : 'Retry this question')

      await target.choose((selected + 1) % props.options.length)
      assert.equal(target.picked.value, selected, 'answer selection stays locked after submission')
    })
  }
}

test('Retry restores focus to the first enabled option in the answered quiz only', async () => {
  const page = createPage()
  const zh = page.mount({ lang: 'zh-CN', props: quizzes.zh })
  const en = page.mount({ lang: 'en-US', props: quizzes.en })

  await zh.activate(0, 'Enter')
  assert.equal(page.activeElement, zh.retry)
  assert.equal(en.answered.value, false)

  await zh.reset()
  assert.equal(page.activeElement, zh.options[0])
  assert.equal(zh.answered.value, false)
  assert.equal(zh.picked.value, null)
  assert.equal(en.answered.value, false)
  assert.equal(en.picked.value, null)
})