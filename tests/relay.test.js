// 수업 서버 → Render 넘기기 (server/lib/relay.js). 키가 있는 서버(Render)는 가짜 AI로 띄운다.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createApp } from '../server/app.js'
import { createMockProvider } from '../server/ai/mock.js'
import { loadConfig } from '../server/config.js'
import { RELAY_HEADER } from '../server/lib/relay.js'

const quiet = { info() {}, warn() {}, error() {} }
const servers = []
const mock = () => createMockProvider({ delayMs: [0, 0] })

async function listen(app) {
  const server = await new Promise((resolve, reject) => {
    const s = app.listen(0, '127.0.0.1', (err) => (err ? reject(err) : resolve(s)))
  })
  servers.push(server)
  return `http://127.0.0.1:${server.address().port}`
}

// Render 대신: 예시 응답을 'anthropic'이라고 답하고, 받은 요청 머리글을 남긴다.
const seen = []
function fakeClaude() {
  const inner = mock()
  return {
    name: 'anthropic',
    model: 'fake-claude',
    async generate(task, input, opts) {
      const out = await inner.generate(task, input, opts)
      return { data: out.data, meta: { ...out.meta, provider: 'anthropic', model: 'fake-claude' } }
    },
  }
}

let render
before(async () => {
  const outer = createApp({ provider: fakeClaude(), log: quiet })
  render = await listen(createServer((req, res) => {
    seen.push({ path: req.url, relay: req.headers[RELAY_HEADER] })
    outer(req, res)
  }))
})
after(() => {
  for (const server of servers) {
    server.closeAllConnections()
    server.close()
  }
})

const combo = { category: '음식 개발', words: ['레몬', '치즈', '꿀'] }
const post = (url, path, body, headers = {}) =>
  fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })

function classroom(relay) {
  return listen(createApp({ provider: mock(), relay, log: quiet }))
}

test('AI 요청을 Render로 넘겨 Render의 답(진짜 AI)을 그대로 돌려준다', async () => {
  const url = await classroom({ url: render })
  seen.length = 0
  const res = await post(url, '/api/ideas/combo', combo)
  assert.equal(res.status, 200)
  const { data } = await res.json()
  assert.equal(data.meta.provider, 'anthropic')
  assert.equal(data.meta.model, 'fake-claude')
  assert.deepEqual(seen, [{ path: '/api/ideas/combo', relay: '1' }], '넘긴 표시를 붙여 한 번만 보낸다')
})

test('Render가 꺼져 있으면 예시 응답으로 대신 답한다', async () => {
  const url = await classroom({ url: 'http://127.0.0.1:9' })
  const res = await post(url, '/api/ideas/combo', combo)
  assert.equal(res.status, 200)
  assert.equal((await res.json()).data.meta.provider, 'mock')
})

test('Render가 5xx·요청 제한(429)이거나 늦으면 예시 응답으로, 입력 오류(400)는 그대로 돌려준다', async () => {
  for (const status of [503, 429]) {
    const fetchImpl = async () => new Response('{"ok":false}', { status, headers: { 'content-type': 'application/json' } })
    const url = await classroom({ url: render, fetchImpl })
    const res = await post(url, '/api/ideas/combo', combo)
    assert.equal(res.status, 200, `${status}`)
    assert.equal((await res.json()).data.meta.provider, 'mock')
  }

  const slow = (u, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  const late = await classroom({ url: render, fetchImpl: slow, timeoutMs: 50 })
  assert.equal((await (await post(late, '/api/ideas/combo', combo)).json()).data.meta.provider, 'mock')

  const url = await classroom({ url: render })
  const bad = await post(url, '/api/ideas/combo', { category: '음식 개발', words: [] })
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).error.code, 'BAD_REQUEST')
})

test("발표 페이지의 'x-bb-ai: mock' 요청과 이미 넘어온 요청은 넘기지 않는다", async () => {
  const url = await classroom({ url: render })
  seen.length = 0
  for (const headers of [{ 'x-bb-ai': 'mock' }, { [RELAY_HEADER]: '1' }]) {
    const res = await post(url, '/api/ideas/combo', combo, headers)
    assert.equal((await res.json()).data.meta.provider, 'mock')
  }
  assert.equal(seen.length, 0)
})

test('/api/health는 넘기는 중(relay)과 넘기는 곳을 알려 준다', async () => {
  const url = await classroom({ url: 'https://idea-wheels.onrender.com' })
  const { data } = await (await fetch(url + '/api/health')).json()
  assert.equal(data.provider, 'relay')
  assert.equal(data.model, 'idea-wheels.onrender.com')
})

test('설정: 키가 먼저, 키가 없고 AI_RELAY_URL이 있으면 relay', () => {
  const relayUrl = 'https://idea-wheels.onrender.com'
  assert.equal(loadConfig({ AI_RELAY_URL: relayUrl }).aiProvider, 'relay')
  assert.equal(loadConfig({ AI_RELAY_URL: relayUrl, ANTHROPIC_API_KEY: 'k' }).aiProvider, 'anthropic', 'Render는 자기에게 넘기지 않는다')
  assert.equal(loadConfig({ AI_RELAY_URL: relayUrl, AI_PROVIDER: 'mock' }).aiProvider, 'mock')
  const noUrl = loadConfig({ AI_PROVIDER: 'relay' })
  assert.equal(noUrl.aiProvider, 'mock')
  assert.equal(noUrl.warnings.length, 1)
})

test('/api/health를 부르면 잠든 Render를 미리 깨운다 (5분에 한 번만)', async () => {
  const calls = []
  const fetchImpl = async (u) => { calls.push(String(u)); return new Response('{}') }
  const url = await classroom({ url: 'https://render.example', fetchImpl })
  await fetch(url + '/api/health')
  await fetch(url + '/api/health')
  assert.deepEqual(calls, ['https://render.example/api/health'])
})
