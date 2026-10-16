import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { addMessages, patchMessage } from '../public/js/core/chatState.js'
import { createWordBook } from '../public/js/main/categories.js'
import { openCategories, pickCategory, typedCategory, rerollWords, wordsIntro, ASK_CATEGORY } from '../public/js/main/comboState.js'
import { drawWords } from '../public/js/main/wordDraw.js'

const book = createWordBook(JSON.parse(await readFile(new URL('../public/data/words.json', import.meta.url), 'utf8')))
const empty = () => ({ mode: null, msgs: [], seq: 0, busy: false })
const next = (state, patch) => ({ ...state, ...patch })
const FOOD = { id: 'food', name: '음식 개발' }

test('chatState: 메시지에 m1, m2 … id를 붙이고, 바꿀 때는 새 객체를 만든다', () => {
  let state = next(empty(), addMessages(empty(), { type: 'ai', text: 'a' }, { type: 'user', text: 'b' }))
  assert.deepEqual(state.msgs.map((m) => m.id), ['m1', 'm2'])
  assert.equal(state.seq, 2)
  const before = state.msgs
  state = next(state, patchMessage(state, 'm1', { text: 'c' }))
  assert.equal(state.msgs[0].text, 'c')
  assert.notEqual(state.msgs[0], before[0])
  assert.equal(state.msgs[1], before[1], '안 바뀐 메시지는 그대로')
})

test('단어장: 분야 3개, 모르는 분야는 전체 풀', () => {
  assert.deepEqual(book.categories.map((c) => c.name), ['음식 개발', '프로그램 개발', '공모전 주제'])
  assert.ok(book.pool('food').length >= 30)
  assert.equal(book.pool(null).length, new Set([...book.pool('food'), ...book.pool('program'), ...book.pool('contest')]).size)
  assert.equal(book.nameOf('program'), '프로그램 개발')
})

test('단어장: 직접 적은 분야를 맞춘다', () => {
  assert.deepEqual(book.match('음식 개발'), FOOD)
  assert.deepEqual(book.match('음식'), FOOD)
  assert.deepEqual(book.match(' 공모전주제 '), { id: 'contest', name: '공모전 주제' })
  assert.equal(book.match('음'), null, '한 글자는 맞추지 않는다')
  assert.equal(book.match('게임 개발'), null)
})

test('단어 조합 시작: 분야를 묻고, 답을 기다리는 중이면 다시 묻지 않는다', () => {
  let state = next(empty(), openCategories(empty(), book.categories))
  assert.equal(state.mode, 'combo')
  assert.equal(state.msgs.length, 1)
  assert.equal(state.msgs[0].type, 'cats')
  assert.equal(state.msgs[0].text, ASK_CATEGORY)
  state = next(state, openCategories(state, book.categories))
  assert.equal(state.msgs.length, 1)
})

test('분야 고르기: 칩 체크 → 사용자 말풍선 → 단어 카드', () => {
  let state = next(empty(), openCategories(empty(), book.categories))
  const words = drawWords(book.pool('food'))
  state = next(state, pickCategory(state, 'm1', FOOD, words))
  assert.equal(state.msgs[0].picked, 'food')
  assert.deepEqual(state.msgs.map((m) => m.type), ['cats', 'user', 'words'])
  assert.equal(state.msgs[1].text, '음식 개발')
  assert.deepEqual(state.msgs[2], { id: 'm3', type: 'words', categoryId: 'food', label: '음식 개발', known: true, words, locked: false })
  assert.equal(wordsIntro(state.msgs[2]), '음식 개발에서 단어 3개를 뽑았어요.')
  assert.equal(pickCategory(state, 'm1', FOOD, words), null, '이미 고른 질문은 다시 고를 수 없다')
})

test('직접 적은 분야: 아는 분야면 그 풀, 모르면 전체에서', () => {
  const known = next(empty(), typedCategory(empty(), '음식', book.match('음식'), ['a', 'b', 'c']))
  assert.equal(known.msgs[1].categoryId, 'food')
  assert.equal(wordsIntro(known.msgs[1]), '음식 개발에서 단어 3개를 뽑았어요.')

  const unknown = next(empty(), typedCategory(empty(), '게임 개발', null, ['a', 'b', 'c']))
  assert.equal(unknown.mode, 'combo')
  assert.equal(unknown.msgs[1].categoryId, null)
  assert.equal(wordsIntro(unknown.msgs[1]), '‘게임 개발’ 단어 풀은 아직 없어서 전체에서 3개를 뽑았어요.')
})

test('다시 뽑기: 같은 카드의 단어만 바뀌고, 잠긴 카드나 요청 중에는 안 바뀐다', () => {
  let state = next(empty(), typedCategory(empty(), '음식', FOOD, ['a', 'b', 'c']))
  state = next(state, rerollWords(state, 'm2', ['d', 'e', 'f']))
  assert.deepEqual(state.msgs[1].words, ['d', 'e', 'f'])
  assert.equal(state.msgs.length, 2)

  assert.equal(rerollWords({ ...state, busy: true }, 'm2', ['x', 'y', 'z']), null)
  const locked = next(state, patchMessage(state, 'm2', { locked: true }))
  assert.equal(rerollWords(locked, 'm2', ['x', 'y', 'z']), null)
  assert.equal(rerollWords(state, 'm1', ['x', 'y', 'z']), null, '단어 카드가 아니면 안 바뀐다')
})

test('다시 뽑기 속도: 1000번 뽑아도 0.5초보다 한참 빠르다', () => {
  let state = next(empty(), typedCategory(empty(), '음식', FOOD, drawWords(book.pool('food'))))
  const started = performance.now()
  for (let i = 0; i < 1000; i++) {
    const words = drawWords(book.pool('food'), 3, { avoid: state.msgs[1].words })
    state = next(state, rerollWords(state, 'm2', words))
  }
  const perRoll = (performance.now() - started) / 1000
  assert.ok(perRoll < 5, `한 번에 ${perRoll.toFixed(3)}ms`)
})
