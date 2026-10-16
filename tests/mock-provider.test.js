import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMockProvider } from '../server/ai/mock.js'
import { ICON_PATHS } from '../shared/icons.js'

const fast = () => createMockProvider({ delayMs: [0, 0] })

function assertSeed(seed) {
  assert.equal(seed.branches.length, 5, '가지는 5개')
  for (const branch of seed.branches) {
    assert.ok(branch.label.length > 0 && branch.label.length <= 14, `가지 이름: ${branch.label}`)
    assert.ok(ICON_PATHS[branch.icon], `없는 아이콘: ${branch.icon}`)
    assert.ok(branch.children.length >= 2 && branch.children.length <= 3, `${branch.label}: 잔가지 ${branch.children.length}개`)
    for (const child of branch.children) assert.ok(child.label.length > 0)
  }
}

test('mock combo: 세 단어로 아이디어와 가지 5개를 만든다', async () => {
  const words = ['레몬', '치즈', '꿀']
  const { data, meta } = await fast().generate('combo', { category: '음식 개발', words })
  assert.ok(data.idea.title)
  assert.ok(data.idea.summary)
  assert.equal(data.idea.rootLabel, '레몬 × 치즈 × 꿀')
  assertSeed(data.seed)
  assert.deepEqual(data.seed.branches.filter((b) => b.kind === 'word').map((b) => b.label), words)
  assert.equal(meta.provider, 'mock')
  assert.equal(meta.model, 'mock')
})

test('mock decode: 조각 3개로 아이디어와 가지 5개를 만든다', async () => {
  for (const topic of ['앱 만들기', '디저트 메뉴', '환경 공모전']) {
    const { data } = await fast().generate('decode', { topic, mash: 'ㅂㅣㅈㅣㄷㅗㅇㅏㄹ' })
    assert.equal(data.fragments.length, 3)
    for (const f of data.fragments) assert.match(f.jamo, /^[ㄱ-ㅣ]+$/)
    assert.ok(data.idea.title && data.idea.rootLabel)
    assertSeed(data.seed)
    assert.equal(data.seed.branches.filter((b) => b.kind === 'frag').length, 3)
  }
})

test('mock decode: 같은 주제를 다시 고르면 다음 예시가 나온다', async () => {
  const provider = fast()
  const first = await provider.generate('decode', { topic: '앱', mash: 'ㅁ' })
  const second = await provider.generate('decode', { topic: '앱', mash: 'ㅁ' })
  assert.notEqual(first.data.idea.title, second.data.idea.title)
})

test('mock decode: 돌려준 답을 고쳐도 다음 답에 번지지 않는다', async () => {
  const provider = createMockProvider({ delayMs: [0, 0] })
  const a = await provider.generate('decode', { topic: '앱', mash: 'ㅁ' })
  a.data.idea.title = '바뀜'
  await provider.generate('decode', { topic: '앱', mash: 'ㅁ' })
  const c = await provider.generate('decode', { topic: '앱', mash: 'ㅁ' })
  assert.notEqual(c.data.idea.title, '바뀜')
})

test('mock: 멈추면(abort) 바로 끝난다', async () => {
  const provider = createMockProvider({ delayMs: [5000, 5000] })
  const controller = new AbortController()
  const started = Date.now()
  const pending = provider.generate('combo', { category: '음식 개발', words: ['a', 'b', 'c'] }, { signal: controller.signal })
  controller.abort(new Error('stop'))
  await assert.rejects(pending, /stop/)
  assert.ok(Date.now() - started < 1000)
})

test('mock: 아직 없는 작업은 INTERNAL', async () => {
  await assert.rejects(fast().generate('ask', {}), (err) => err.code === 'INTERNAL')
})
