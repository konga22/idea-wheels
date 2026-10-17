// 발표 페이지(/slides): 녹화 답 찾기 · 녹화 단어와 난타 · 보관함 장면 · 장면 이어 틀기 (화면 없이)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRecorded, archiveRecords, answerKey, CATEGORY_IDS } from '../public/js/demo/answers.js'
import { SCENES, chainOf, planScene } from '../public/js/demo/scenes.js'
import { SLIDES } from '../public/slides/content.js'
import { isValidRecord, isValidMap } from '../public/js/team/archive.js'
import { ComboRequest, RandomRequest, GrowRequest, WildRequest, BridgeRequest } from '../server/ai/schemas.js'
import { isValidMash } from '../shared/mash.js'

const fx = JSON.parse(await readFile(new URL('../public/data/demo-answers.json', import.meta.url), 'utf8'))
const words = JSON.parse(await readFile(new URL('../public/data/words.json', import.meta.url), 'utf8'))
const recorded = createRecorded(fx)

test('녹화 답: 녹화할 때 보낸 요청은 지금 서버도 그대로 받는다', () => {
  for (const sample of [fx.combo, ...fx.archive.filter((a) => !a.data.fragments)]) assert.ok(ComboRequest.safeParse(sample.input).success)
  for (const sample of [fx.decode, ...fx.archive.filter((a) => a.data.fragments)]) {
    assert.ok(RandomRequest.safeParse(sample.input).success)
    assert.ok(isValidMash(sample.input.mash))
  }
  assert.ok(GrowRequest.safeParse(fx.grow.input).success)
  assert.ok(WildRequest.safeParse(fx.wild.input).success)
  assert.ok(BridgeRequest.safeParse(fx.bridge.input).success)
})

test('녹화 답: 같은 요청이면 녹화 답을, 다르면 null을 준다', () => {
  const combo = recorded.answer('/ideas/combo', fx.combo.input)
  assert.equal(combo.data.idea.title, fx.combo.data.idea.title)
  assert.deepEqual(combo.data.meta, { provider: 'anthropic', model: 'claude-sonnet-5-5', promptVersion: 'recorded', latencyMs: fx.combo.latencyMs })
  assert.equal(recorded.answer('/ideas/combo', { ...fx.combo.input, category: '게임 개발' }), null, '분야가 다르면 다른 요청')
  assert.equal(recorded.answer('/ideas/combo', { ...fx.combo.input, words: [...fx.combo.input.words].reverse() }), null)
  assert.equal(recorded.answer('/ideas/random', { ...fx.decode.input, mash: 'ㅂㅣ' }), null)
  assert.equal(recorded.answer('/map/grow', { nope: true }), null, '본문 모양이 다르면 null')
  assert.equal(answerKey('/health', {}), null)
})

test('녹화 답: 해독 · 엉뚱하게 조각에는 서버처럼 verified가 붙고, 모두 난타 안에 있다', () => {
  const decode = recorded.answer('/ideas/random', fx.decode.input)
  assert.deepEqual(decode.data.fragments.map((f) => f.verified), [true, true, true])
  const wild = recorded.answer('/map/wild', fx.wild.input)
  assert.deepEqual(wild.data.children.map((c) => c.verified), [true, true])
})

test('녹화 답: 잇기는 어느 가지를 먼저 골랐는지와 상관없다. 돌려준 답을 고쳐도 다음 답은 그대로', () => {
  const swapped = { ...fx.bridge.input, a: fx.bridge.input.b, b: fx.bridge.input.a }
  assert.equal(recorded.answer('/map/bridge', swapped).data.label, fx.bridge.data.label)
  const first = recorded.answer('/map/grow', fx.grow.input)
  first.data.children.length = 0
  assert.equal(recorded.answer('/map/grow', fx.grow.input).data.children.length, fx.grow.data.children.length)
})

test('녹화 단어: 분야마다 녹화한 단어를 먼저 내놓고, 다시 뽑기는 다른 묶음으로', () => {
  const first = recorded.pickWords('음식 개발')
  assert.deepEqual(first, fx.combo.input.words)
  const second = recorded.pickWords('음식 개발', first)
  assert.ok(second && second.every((w) => !first.includes(w)), '방금 단어와 안 겹친다')
  assert.ok(recorded.answer('/ideas/combo', { category: '음식 개발', words: second }), '다시 뽑은 단어도 녹화 답이 있다')
  assert.deepEqual(recorded.pickWords('음식 개발', second), first, '번갈아 나온다')
  const program = recorded.pickWords('프로그램 개발')
  assert.equal(recorded.pickWords('프로그램 개발', program), null, '녹화가 하나뿐이면 다시 뽑기는 진짜로 뽑는다')
  assert.equal(recorded.pickWords('게임 개발'), null)
})

test('녹화 난타: 주제 · 가지가 녹화 때와 같으면 그때 난타를 쓴다', () => {
  assert.equal(recorded.topicMash(fx.decode.input.topic), fx.decode.input.mash)
  assert.equal(recorded.topicMash('학교 축제'), null)
  assert.equal(recorded.wildMash(fx.wild.input.path), fx.wild.input.mash)
  assert.equal(recorded.wildMash(['귤껍질 디버거', '머 · 뭐?']), null)
})

test('보관함 장면: 녹화 답 4개가 보관함 형식에 맞고, 첫 번째만 고정', () => {
  const { index, records } = archiveRecords(fx, Date.UTC(2026, 9, 17, 9))
  assert.equal(records.length, fx.archive.length)
  for (const record of records) {
    assert.ok(isValidRecord(record), record.id)
    assert.ok(isValidMap(record.map), record.id)
  }
  assert.deepEqual(index.map((e) => e.pinned), [true, false, false, false])
  assert.deepEqual(records.map((r) => r.kind), ['combo', 'combo', 'random', 'combo'])
  assert.equal(records[0].updatedAt, '2026-10-17T09:00:00.000Z')
  assert.equal(records[1].updatedAt, '2026-10-16T09:00:00.000Z')
})

test('분야 이름 → id 표가 words.json과 같다', () => {
  assert.deepEqual(CATEGORY_IDS, Object.fromEntries(words.categories.map((c) => [c.name, c.id])))
})

test('장면: 부모를 따라 올라가면 시작화면이 나온다', () => {
  for (const name of Object.keys(SCENES)) assert.equal(chainOf(name)[0], 'start', name)
  assert.deepEqual(chainOf('expand'), ['start', 'presenter', 'mindmap', 'expand'])
  assert.deepEqual(chainOf('nope'), [])
})

test('장면 계획: 처음 열면 부모는 빠르게, 이어지면 남은 것만, 손댔거나 다른 갈래면 다시 연다', () => {
  assert.deepEqual(planScene(null, 'mindmap').map((p) => [p.scene, p.fast]), [['start', true], ['presenter', true], ['mindmap', false]])
  assert.deepEqual(planScene('presenter', 'expand').map((p) => [p.scene, p.fast]), [['mindmap', false], ['expand', false]])
  assert.deepEqual(planScene('expand', 'expand'), [], '이미 그 장면이면 할 일이 없다')
  assert.equal(planScene('presenter', 'expand', { dirty: true }), null)
  assert.equal(planScene('expand', 'mindmap'), null, '뒤로 가면 다시 연다')
  assert.equal(planScene('decode', 'mindmap'), null, '발표 모드 갈래가 아니다')
  assert.equal(planScene(null, 'nope'), null)
})

test('슬라이드: 장면 이름은 모두 있는 장면이고, 첫 슬라이드는 장면을 정한다', () => {
  assert.ok(SLIDES[0].scene)
  for (const slide of SLIDES) {
    if (slide.scene !== null) assert.ok(SCENES[slide.scene], `${slide.id}: ${slide.scene}`)
    assert.ok(slide.title && slide.section, slide.id)
  }
  assert.equal(new Set(SLIDES.map((s) => s.id)).size, SLIDES.length, 'id가 겹치지 않는다')
})
