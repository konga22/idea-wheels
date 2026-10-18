import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from '../server/app.js'
import { createMockProvider } from '../server/ai/mock.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

let server
let base

before(async () => {
  const app = createApp({ provider: createMockProvider({ delayMs: [0, 0] }), version: 'test' })
  server = await new Promise((resolve, reject) => {
    const s = app.listen(0, '127.0.0.1', (err) => (err ? reject(err) : resolve(s)))
  })
  base = `http://127.0.0.1:${server.address().port}`
})

after(() => {
  server.closeAllConnections()
  server.close()
})

function postRaw(path, body) {
  return fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
}

test('GET /api/health: 200, 지금 쓰는 AI를 알려 준다', async () => {
  const res = await fetch(`${base}/api/health`)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('x-request-id'), /^[A-Za-z0-9_-]{8,64}$/)
  assert.deepEqual(await res.json(), {
    ok: true,
    data: { status: 'ok', version: 'test', provider: 'mock', model: 'mock' },
  })
})

test('x-request-id: 올바른 값은 그대로, 이상한 값은 새로 만든다', async () => {
  const kept = await fetch(`${base}/api/health`, { headers: { 'x-request-id': 'abc_DEF-1234' } })
  assert.equal(kept.headers.get('x-request-id'), 'abc_DEF-1234')

  const replaced = await fetch(`${base}/api/health`, { headers: { 'x-request-id': 'bad id<script>' } })
  assert.notEqual(replaced.headers.get('x-request-id'), 'bad id<script>')
  assert.match(replaced.headers.get('x-request-id'), /^[0-9a-f-]{36}$/)
})

test('없는 /api 주소: 404 NOT_FOUND 봉투', async () => {
  const res = await fetch(`${base}/api/nope`)
  assert.equal(res.status, 404)
  const body = await res.json()
  assert.equal(body.ok, false)
  assert.equal(body.error.code, 'NOT_FOUND')
  assert.equal(body.error.retryable, false)
  assert.equal(body.error.requestId, res.headers.get('x-request-id'))
  assert.ok(body.error.message)
})

test('16KB보다 큰 본문: 413 PAYLOAD_TOO_LARGE', async () => {
  const res = await postRaw('/api/nope', JSON.stringify({ topic: 'x'.repeat(17 * 1024) }))
  assert.equal(res.status, 413)
  assert.equal((await res.json()).error.code, 'PAYLOAD_TOO_LARGE')
})

test('깨진 JSON: 400 BAD_REQUEST', async () => {
  const res = await postRaw('/api/nope', '{"topic":')
  assert.equal(res.status, 400)
  assert.equal((await res.json()).error.code, 'BAD_REQUEST')
})

test('GET /: 시작화면과 보안 헤더', async () => {
  const res = await fetch(`${base}/`)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type'), /text\/html/)
  const csp = res.headers.get('content-security-policy')
  assert.match(csp, /default-src 'self'/)
  assert.match(csp, /object-src 'none'/)
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/)
  assert.match(csp, /frame-ancestors 'self'/, '같은 서버(발표 페이지)만 앱을 띄울 수 있다')
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(res.headers.get('x-powered-by'), null)
  assert.match(await res.text(), /<div id="app"/)
})

test('GET /slides/: 발표 페이지와 녹화 답', async () => {
  const page = await fetch(`${base}/slides/`)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /<main id="slides"/)
  const answers = await fetch(`${base}/data/demo-answers.json`)
  assert.equal(answers.status, 200)
  assert.ok((await answers.json()).combo.data.idea.title)
})

test('GET /ppt: 발표 페이지 짧은 주소로 옮겨 준다', async () => {
  for (const [from, to] of [['/ppt', '/slides/'], ['/ppt/', '/slides/'], ['/ppt?x=1', '/slides/?x=1']]) {
    const res = await fetch(base + from, { redirect: 'manual' })
    assert.equal(res.status, 302, from)
    assert.equal(res.headers.get('location'), to, from)
  }
})

test('정적 파일: 공용 아이콘과 단어 풀', async () => {
  const icons = await fetch(`${base}/shared/icons.js`)
  assert.equal(icons.status, 200)
  assert.match(icons.headers.get('content-type'), /javascript/)

  const data = await fetch(`${base}/data/words.json`)
  assert.equal(data.status, 200)
  assert.equal((await data.json()).categories.length, 3)
})

test('브라우저로 가는 파일에 API 키가 없다', async () => {
  for (const dir of ['public', 'shared']) {
    for (const file of await listFiles(join(ROOT, dir))) {
      const text = await readFile(file, 'utf8')
      assert.doesNotMatch(text, /sk-ant-/, `${file}에 API 키처럼 보이는 글이 있어요`)
    }
  }
})

test('메인 코드(js/main)는 팀 코드(js/team)를 import하지 않는다', async () => {
  for (const file of await listFiles(join(ROOT, 'public/js/main'))) {
    const text = await readFile(file, 'utf8')
    assert.doesNotMatch(text, /from\s+['"][^'"]*\/team\//, `${file}`)
  }
})

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true })
  return entries.filter((e) => e.isFile()).map((e) => join(e.parentPath ?? e.path, e.name))
}
