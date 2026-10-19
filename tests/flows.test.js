// 브라우저 흐름의 상태 바꾸기 (창조 · 랜덤 아이디어 · AI 요청 관문). 화면 없이 검사한다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStore } from '../public/js/core/store.js'
import { createAiGate } from '../public/js/core/aiGate.js'
import { addResult, addMessages } from '../public/js/core/chatState.js'
import { typedCategory, startCreate, finishCreate, failCreate, stopCreate, drawAgain, STOPPED } from '../public/js/main/comboState.js'
import { openTopics, startDecode, revealFragments, finishDecode, failDecode, stopDecode } from '../public/js/team/randomState.js'
import { tickFor, glowParts, FIRST_TICK, LAST_TICK, WAITING_TICKS, TYPING_MS, WAITING_ROTATE_MS } from '../public/js/team/loadingTicks.js'

const empty = () => ({ mode: null, msgs: [], seq: 0, busy: false })
const next = (state, patch) => ({ ...state, ...patch })
const FOOD = { id: 'food', name: '음식 개발' }
const IDEA = { idea: { title: 't', summary: 's', rootLabel: 'r' }, seed: { branches: [] }, meta: { provider: 'mock' } }

function wordsState() {
  return next(empty(), typedCategory(empty(), '음식', FOOD, ['레몬', '치즈', '꿀'])) // m1 user, m2 words
}

test('창조: 단어 카드를 잠그고 섞는 중 카드를 붙인다. 요청 중이거나 잠긴 카드는 안 된다', () => {
  const state = next(wordsState(), startCreate(wordsState(), 'm2', 1000))
  assert.equal(state.msgs[1].locked, true)
  assert.deepEqual(state.msgs[2], { id: 'm3', type: 'think', words: ['레몬', '치즈', '꿀'], startedAt: 1000 })
  assert.equal(startCreate(state, 'm2'), null)
  assert.equal(startCreate({ ...wordsState(), busy: true }, 'm2'), null)
})

test('창조 성공: 섞는 중 카드를 지우고 결과 카드를 붙인다. 단어 카드는 잠긴 채', () => {
  let state = next(wordsState(), startCreate(wordsState(), 'm2'))
  state = next(state, finishCreate(state, 'm3', 'm2', IDEA))
  assert.deepEqual(state.msgs.map((m) => m.type), ['user', 'words', 'result'])
  const result = state.msgs[2]
  assert.equal(result.kind, 'combo')
  assert.equal(result.old, false)
  assert.deepEqual(result.source, { categoryId: 'food', label: '음식 개발', known: true, words: ['레몬', '치즈', '꿀'] })
  assert.equal(state.msgs[1].locked, true)
})

test('창조 실패: 같은 자리에 안내, 단어 카드는 다시 열린다', () => {
  let state = next(wordsState(), startCreate(wordsState(), 'm2'))
  state = next(state, failCreate(state, 'm3', 'm2', { message: '응답이 너무 오래 걸려요.', retryable: true }))
  assert.deepEqual(state.msgs[2], {
    id: 'm3', type: 'error', text: '응답이 너무 오래 걸려요.', flow: 'combo', retryable: true, retry: { wordsId: 'm2' },
  })
  assert.equal(state.msgs[1].locked, false)
})

test('창조 멈춤: 멈췄다고 알리고 단어 카드를 다시 연다. 새 아이디어로 지워졌으면 아무것도 안 한다', () => {
  let state = next(wordsState(), startCreate(wordsState(), 'm2'))
  state = next(state, stopCreate(state, 'm3', 'm2'))
  assert.deepEqual(state.msgs[2], { id: 'm3', type: 'ai', text: STOPPED })
  assert.equal(state.msgs[1].locked, false)
  assert.equal(stopCreate(empty(), 'm3', 'm2'), null)
  assert.equal(finishCreate(empty(), 'm3', 'm2', IDEA), null)
})

test('결과 카드: 새 결과가 붙으면 앞 결과는 old가 된다', () => {
  let state = next(empty(), addResult(empty(), { kind: 'combo', ...IDEA }))
  state = next(state, addResult(state, { kind: 'random', ...IDEA }))
  assert.deepEqual(state.msgs.map((m) => m.old), [true, false])
})

test('단어 다시 뽑기(결과 카드): 같은 분야로 새 단어 카드', () => {
  const state = next(empty(), drawAgain(empty(), { categoryId: 'food', label: '음식 개발', known: true }, ['a', 'b', 'c']))
  assert.equal(state.msgs[0].type, 'words')
  assert.equal(state.msgs[0].categoryId, 'food')
  assert.equal(state.mode, 'combo')
})

test('랜덤 아이디어: 주제 묻기 → 로딩 → 조각 → 결과', () => {
  let state = next(empty(), openTopics(empty()))
  assert.equal(state.msgs[0].type, 'topics')
  assert.deepEqual(openTopics(state), { mode: 'random' }, '방금 물어봤으면 다시 묻지 않는다')

  state = next(state, startDecode(state, '학교 축제', 'ㅂㅣ;ㅈㅣㄷㅗ', 1000))
  assert.deepEqual(state.msgs.map((m) => m.type), ['topics', 'user', 'decode'])
  assert.equal(state.msgs[2].found, null)

  const fragments = [{ jamo: 'ㅂㅣ', label: '비', verified: true }]
  state = next(state, revealFragments(state, 'm3', fragments))
  assert.equal(state.msgs[2].found, fragments)

  state = next(state, finishDecode(state, 'm3', { ...IDEA, fragments }, 3400))
  assert.equal(state.msgs[2].doneMs, 2400)
  assert.equal(state.msgs[3].type, 'result')
  assert.equal(state.msgs[3].kind, 'random')
  assert.deepEqual(state.msgs[3].source, { topic: '학교 축제', mash: 'ㅂㅣ;ㅈㅣㄷㅗ', fragments })
})

test('랜덤 아이디어 실패 · 멈춤: 로딩 카드 자리에 안내', () => {
  const state = next(empty(), startDecode(empty(), '학교', 'ㅂㅣㅂㅣㅂㅣㅂㅣ'))
  const failed = next(state, failDecode(state, 'm2', { message: '잠깐 쉬었다 해요', retryable: true }))
  assert.deepEqual(failed.msgs[1], { id: 'm2', type: 'error', text: '잠깐 쉬었다 해요', flow: 'random', retryable: true, retry: { topic: '학교' } })
  const stopped = next(state, stopDecode(state, 'm2'))
  assert.equal(stopped.msgs[1].type, 'ai')
})

test('AI 관문: 한 번에 하나만, 끝나면 busy를 푼다', async () => {
  const store = createStore({ ...empty() })
  const gate = createAiGate(store)
  let release
  const first = gate.run(addMessages(store.get(), { type: 'think' }), () => new Promise((r) => { release = r }))
  assert.equal(store.get().busy, true)
  assert.equal(store.get().msgs.length, 1, 'patch와 busy가 한 번에 반영된다')
  assert.deepEqual(await gate.run({}, async () => 'x'), { status: 'busy' })
  release('done')
  assert.deepEqual(await first, { status: 'ok', value: 'done' })
  assert.equal(store.get().busy, false)
})

test('AI 관문: 멈추면 끊고, 늦게 온 응답은 버린다', async () => {
  const store = createStore({ ...empty() })
  const gate = createAiGate(store)
  let seenSignal
  const pending = gate.run({}, (signal) => {
    seenSignal = signal
    return new Promise((resolve) => setTimeout(() => resolve('late'), 20))
  })
  assert.equal(gate.stop(), true)
  assert.equal(seenSignal.aborted, true)
  assert.equal(store.get().busy, false)
  assert.deepEqual(await pending, { status: 'stopped' })
  assert.equal(gate.stop(), false, '끊을 게 없으면 false')
})

test('AI 관문: 에러는 그대로 넘겨준다', async () => {
  const gate = createAiGate(createStore({ ...empty() }))
  const error = Object.assign(new Error('x'), { code: 'AI_TIMEOUT' })
  assert.deepEqual(await gate.run({}, async () => { throw error }), { status: 'error', error })
})

test('로딩 문구: 두드리는 중 → 기다리는 동안 재치 있는 문구가 돌아감 → 답이 오면 엮는 중', () => {
  assert.equal(tickFor(0, false), FIRST_TICK)
  assert.equal(tickFor(TYPING_MS, false), WAITING_TICKS[0])
  assert.equal(tickFor(TYPING_MS + WAITING_ROTATE_MS, false), WAITING_TICKS[1])
  assert.equal(tickFor(TYPING_MS + WAITING_ROTATE_MS * WAITING_TICKS.length, false), WAITING_TICKS[0], '다 돌면 처음부터')
  assert.equal(tickFor(20_000, true), LAST_TICK, '엮는 중은 답이 왔을 때만')
  assert.ok(!WAITING_TICKS.includes(LAST_TICK))
  assert.ok(WAITING_TICKS.length * WAITING_ROTATE_MS >= 20_000, '보통 기다리는 15~20초 동안 같은 문구가 다시 나오지 않는다')
  for (const tick of [FIRST_TICK, LAST_TICK, ...WAITING_TICKS]) assert.ok([...tick].length <= 20, `폰 한 줄에 들어간다: ${tick}`)
  assert.equal(new Set(WAITING_TICKS).size, WAITING_TICKS.length, '겹치는 문구가 없다')
})

test('로딩 문구: 귀여운 낱말만 빛나는 조각으로 나뉜다', () => {
  assert.deepEqual(glowParts('리트리버가 간식 달라고 조르는 중'), [['리트리버', true], ['가 ', false], ['간식', true], [' 달라고 조르는 중', false]])
  assert.deepEqual(glowParts(LAST_TICK), [[LAST_TICK, false]], '귀여운 낱말이 없으면 그대로')
  for (const tick of [FIRST_TICK, LAST_TICK, ...WAITING_TICKS]) assert.equal(glowParts(tick).map(([text]) => text).join(''), tick)
})
