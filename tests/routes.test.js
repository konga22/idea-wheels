// /api/ideas/combo · /api/ideas/random 통합 테스트 (예시 응답 provider)
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../server/app.js'
import { createMockProvider } from '../server/ai/mock.js'
import { AppError } from '../server/lib/errors.js'
import { makeMash } from '../shared/mash.js'

const quiet = { info() {}, warn() {}, error() {} }
const servers = []

async function start(options = {}) {
  const app = createApp({ provider: createMockProvider({ delayMs: [0, 0] }), log: quiet, ...options })
  const server = await new Promise((resolve, reject) => {
    const s = app.listen(0, '127.0.0.1', (err) => (err ? reject(err) : resolve(s)))
  })
  servers.push(server)
  return `http://127.0.0.1:${server.address().port}`
}

let base
before(async () => {
  base = await start()
})
after(() => {
  for (const server of servers) {
    server.closeAllConnections()
    server.close()
  }
})

const post = (url, path, body) =>
  fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

test('POST /api/ideas/combo: 아이디어 + 가지 5개 + meta', async () => {
  const res = await post(base, '/api/ideas/combo', { category: '음식 개발', words: ['레몬', '치즈', '꿀'] })
  assert.equal(res.status, 200)
  const { ok, data } = await res.json()
  assert.equal(ok, true)
  assert.ok(data.idea.title && data.idea.summary && data.idea.rootLabel)
  assert.equal(data.seed.branches.length, 5)
  assert.deepEqual(Object.keys(data.meta).sort(), ['latencyMs', 'model', 'promptVersion', 'provider'])
  assert.equal(data.meta.provider, 'mock')
})

test("'x-bb-ai: mock'을 붙인 요청은 키가 있어도 예시 응답으로 답한다 (발표 페이지)", async () => {
  let called = 0
  const paid = { name: 'anthropic', model: 'paid', async generate() { called += 1; throw new AppError('AI_UNAVAILABLE') } }
  const url = await start({ provider: paid, mock: createMockProvider({ delayMs: [0, 0] }) })
  const res = await fetch(url + '/api/ideas/combo', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-bb-ai': 'mock' },
    body: JSON.stringify({ category: '음식 개발', words: ['레몬', '치즈', '꿀'] }),
  })
  assert.equal(res.status, 200)
  assert.equal((await res.json()).data.meta.provider, 'mock')
  assert.equal(called, 0)
  const plain = await post(url, '/api/ideas/combo', { category: '음식 개발', words: ['레몬', '치즈', '꿀'] })
  assert.equal(plain.status, 503, '헤더가 없으면 원래 AI를 부른다')
  assert.equal(called, 1)
})

test('POST /api/ideas/combo: 단어가 3개가 아니거나 너무 길면 BAD_REQUEST', async () => {
  for (const body of [
    { category: '음식', words: ['a', 'b'] },
    { category: '음식', words: ['a', 'b', 'x'.repeat(13)] },
    { category: '', words: ['a', 'b', 'c'] },
    { category: '음식', words: ['a', 'b', 'c'], extra: 1 },
  ]) {
    const res = await post(base, '/api/ideas/combo', body)
    assert.equal(res.status, 400, JSON.stringify(body))
    assert.equal((await res.json()).error.code, 'BAD_REQUEST')
  }
})

test('POST /api/ideas/random: 조각 3개에 verified가 붙는다', async () => {
  const res = await post(base, '/api/ideas/random', { topic: '학교 축제', mash: makeMash() })
  assert.equal(res.status, 200)
  const { data } = await res.json()
  assert.equal(data.fragments.length, 3)
  for (const f of data.fragments) assert.equal(typeof f.verified, 'boolean')
  assert.equal(data.seed.branches.length, 5)
})

test('POST /api/ideas/random: 조각 자모가 난타 안에 있으면 verified true', async () => {
  // 예시 응답의 '프로그램' 첫 답은 ㅂㅣ · ㅈㅣㄷㅗ · ㅇㅏㄹ 조각이다.
  const fresh = await start()
  const res = await post(fresh, '/api/ideas/random', { topic: '앱 만들기', mash: 'ㅋㅂㅣ;ㅏㅈㅣㄷㅗ.ㅇㅏㄹㅁㅎ' })
  const { data } = await res.json()
  assert.deepEqual(data.fragments.map((f) => f.verified), [true, true, true])
})

test('POST /api/ideas/random: 난타가 이상하면 MASH_INVALID, 주제가 없으면 BAD_REQUEST', async () => {
  const bad = await post(base, '/api/ideas/random', { topic: '학교', mash: 'hello world!' })
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).error.code, 'MASH_INVALID')

  const noTopic = await post(base, '/api/ideas/random', { topic: '   ', mash: makeMash() })
  assert.equal((await noTopic.json()).error.code, 'BAD_REQUEST')

  const longTopic = await post(base, '/api/ideas/random', { topic: '가'.repeat(31), mash: makeMash() })
  assert.equal((await longTopic.json()).error.code, 'BAD_REQUEST')
})

test('요청 제한: 1분에 perMinute번을 넘으면 RATE_LIMITED + Retry-After', async () => {
  const url = await start({ limits: { perMinute: 2 } })
  const body = { category: '음식 개발', words: ['a', 'b', 'c'] }
  assert.equal((await post(url, '/api/ideas/combo', body)).status, 200)
  assert.equal((await post(url, '/api/ideas/combo', body)).status, 200)
  const res = await post(url, '/api/ideas/combo', body)
  assert.equal(res.status, 429)
  assert.ok(Number(res.headers.get('retry-after')) > 0)
  const { error } = await res.json()
  assert.equal(error.code, 'RATE_LIMITED')
  assert.equal(error.retryable, true)
})

test('요청 제한: 하루 perDay번을 넘으면 DAILY_LIMIT. 잘못된 요청은 세지 않는다', async () => {
  const url = await start({ limits: { perDay: 1 } })
  assert.equal((await post(url, '/api/ideas/combo', { category: 'x', words: ['a'] })).status, 400)
  assert.equal((await post(url, '/api/ideas/random', { topic: '학교', mash: makeMash() })).status, 200)
  const res = await post(url, '/api/ideas/combo', { category: '음식 개발', words: ['a', 'b', 'c'] })
  assert.equal(res.status, 429)
  assert.equal((await res.json()).error.code, 'DAILY_LIMIT')
})

test('브라우저가 연결을 끊으면 AI 호출도 취소된다', async () => {
  let aborted = null
  const slow = {
    name: 'mock',
    model: 'slow',
    generate: (task, input, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => {
          aborted = true
          reject(signal.reason)
        })
      }),
  }
  const url = await start({ provider: slow })
  const controller = new AbortController()
  const pending = fetch(`${url}/api/ideas/combo`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ category: '음식 개발', words: ['a', 'b', 'c'] }),
    signal: controller.signal,
  }).catch(() => 'aborted')
  await new Promise((r) => setTimeout(r, 50))
  controller.abort()
  assert.equal(await pending, 'aborted')
  await new Promise((r) => setTimeout(r, 50))
  assert.equal(aborted, true)
})

// ── 가지 넓히기 API ──────────────────────────────────────────

const branch = { idea: { title: '우산 챙김 알림 앱' }, path: ['우산 알림', '비 · 날씨'], siblings: ['강수 예보'] }

test('POST /api/map/grow: 하위 가지 2~3개, 이미 있는 가지와 안 겹친다', async () => {
  const res = await post(base, '/api/map/grow', branch)
  assert.equal(res.status, 200)
  const { data } = await res.json()
  assert.ok(data.children.length >= 2 && data.children.length <= 3)
  for (const c of data.children) {
    assert.ok(c.label && c.icon)
    assert.notEqual(c.label, '강수 예보')
  }
  assert.equal(data.meta.provider, 'mock')
})

test('POST /api/map/wild: 조각 2개에 자모와 verified가 붙는다', async () => {
  const res = await post(base, '/api/map/wild', { ...branch, mash: 'ㅋㅂㅣ;ㅏㅈㅣㄷㅗ.ㅇㅏㄹㅁㅎ' })
  assert.equal(res.status, 200)
  const { data } = await res.json()
  assert.equal(data.children.length, 2)
  for (const c of data.children) {
    assert.ok(c.jamo)
    assert.equal(c.verified, true, '예시 응답은 난타에서 실제로 떼어 온다')
  }
})

test('POST /api/map/bridge: 잇는 아이디어 이름 · 한 줄 설명 · 아이콘', async () => {
  const res = await post(base, '/api/map/bridge', { idea: branch.idea, a: { path: ['우산 알림', '비 · 날씨'] }, b: { path: ['우산 알림', '더 키워 보기'] } })
  assert.equal(res.status, 200)
  const { data } = await res.json()
  assert.ok(data.label.length <= 20)
  assert.ok(data.summary)
  assert.equal(data.icon, 'link')
})

test('가지 넓히기 API: 이상한 요청은 BAD_REQUEST / MASH_INVALID', async () => {
  const cases = [
    ['/api/map/grow', { ...branch, path: [] }, 'BAD_REQUEST'],
    ['/api/map/grow', { ...branch, path: Array(7).fill('가') }, 'BAD_REQUEST'],
    ['/api/map/grow', { ...branch, siblings: Array(13).fill('가') }, 'BAD_REQUEST'],
    ['/api/map/grow', { ...branch, idea: {} }, 'BAD_REQUEST'],
    ['/api/map/wild', { ...branch, mash: 'abc' }, 'MASH_INVALID'],
    ['/api/map/bridge', { idea: branch.idea, a: { path: ['가'] } }, 'BAD_REQUEST'],
  ]
  for (const [path, body, code] of cases) {
    const res = await post(base, path, body)
    assert.equal((await res.json()).error.code, code, `${path} ${JSON.stringify(body).slice(0, 60)}`)
  }
})
