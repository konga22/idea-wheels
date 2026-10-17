// README 화면 캡처: npm run capture → docs/images/*.png
// 이 컴퓨터에 설치된 Chrome으로 앱을 직접 눌러 가며 찍는다. (playwright-core, 브라우저를 따로 내려받지 않음)
// AI 답은 2026-10-17 측정 때 Sonnet 5.5가 실제로 낸 답(public/data/demo-answers.json, 발표 페이지와 같은 것)을 돌려준다.
// 그래서 크레딧을 쓰지 않고, 몇 번을 찍어도 같은 화면이 나온다.
import { chromium } from 'playwright-core'
import { readFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createApp } from '../server/app.js'
import { createMockProvider } from '../server/ai/mock.js'
import { archiveRecords } from '../public/js/demo/answers.js'
import { mashContains } from '../shared/mash.js'

const ROOT = new URL('..', import.meta.url)
const OUT = new URL('docs/images/', ROOT)
const fx = JSON.parse(await readFile(new URL('public/data/demo-answers.json', ROOT), 'utf8'))
const quiet = { info() {}, warn() {}, error() {} }

// ── 녹화된 AI 답 ──
const meta = (ms) => ({ provider: 'anthropic', model: 'claude-sonnet-5-5', latencyMs: ms, promptVersion: 'recorded' })
const verify = (mash, pieces) => pieces.map((p) => ({ ...p, verified: mashContains(mash, p.jamo) }))
const ANSWERS = {
  '/api/ideas/combo': { delay: 1400, data: { ...fx.combo.data, meta: meta(fx.combo.latencyMs) } },
  '/api/ideas/random': { delay: 1500, data: { ...fx.decode.data, fragments: verify(fx.decode.input.mash, fx.decode.data.fragments), meta: meta(fx.decode.latencyMs) } },
  '/api/map/grow': { delay: 900, data: { ...fx.grow.data, meta: meta(fx.grow.latencyMs) } },
  '/api/map/wild': { delay: 900, data: { children: verify(fx.wild.input.mash, fx.wild.data.children), meta: meta(fx.wild.latencyMs) } },
  '/api/map/bridge': { delay: 900, data: { ...fx.bridge.data, meta: meta(fx.bridge.latencyMs) } },
}

// ── 보관함에 미리 넣어 둘 아이디어 (발표 페이지의 보관함 장면과 같다) ──
const archiveSeed = () => archiveRecords(fx, Date.UTC(2026, 9, 17, 9))

// ── 앱 서버 (AI는 위 녹화 답으로 바꿔 치기) ──
const app = createApp({ provider: createMockProvider({ delayMs: [0, 0] }), version: 'readme', log: quiet })
const server = await new Promise((resolve, reject) => {
  const s = app.listen(0, '127.0.0.1', (err) => (err ? reject(err) : resolve(s)))
})
const base = `http://127.0.0.1:${server.address().port}`

const mashSource = await readFile(new URL('shared/mash.js', ROOT), 'utf8')
const wordsJson = JSON.parse(await readFile(new URL('public/data/words.json', ROOT), 'utf8'))
const food = wordsJson.categories.find((c) => c.id === 'food')
food.words = [...fx.combo.input.words, ...food.words.filter((w) => !fx.combo.input.words.includes(w))]

const browser = await chromium.launch({ channel: 'chrome' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function open({ dark = false, presenter = false, archive = false, width = 390, height = 844 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light', locale: 'ko-KR' })
  await context.addInitScript(({ presenter, seed, mashes }) => {
    Math.random = () => 0 // 단어 뽑기 · 명언 순서를 매번 같게
    globalThis.__bbFixtureMash = [...mashes]
    localStorage.clear()
    if (presenter) localStorage.setItem('bb.v1.settings', JSON.stringify({ presenter: true }))
    if (seed) {
      localStorage.setItem('bb.v1.index', JSON.stringify(seed.index))
      for (const r of seed.records) localStorage.setItem(`bb.v1.idea.${r.id}`, JSON.stringify(r))
    }
  }, { presenter, seed: archive ? archiveSeed() : null, mashes: [fx.decode.input.mash, fx.wild.input.mash] })

  // 난타는 녹화 때와 같은 것을 쓴다 (발도장 · 발표 모드의 글자 칠하기가 녹화 답과 맞도록)
  await context.route('**/shared/mash.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: mashSource.replace('export function makeMash(random = Math.random) {',
      'export function makeMash(random = Math.random) {\n  if (globalThis.__bbFixtureMash?.length) return globalThis.__bbFixtureMash.shift()'),
  }))
  await context.route('**/data/words.json', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(wordsJson) }))
  await context.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/health') return route.fulfill({ json: { ok: true, data: { status: 'ok', version: 'readme', provider: 'anthropic', model: 'claude-sonnet-5-5' } } })
    const answer = ANSWERS[path]
    if (!answer) return route.continue()
    await wait(answer.delay)
    return route.fulfill({ json: { ok: true, data: answer.data } })
  })

  const page = await context.newPage()
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await wait(400)
  return page
}

async function shot(page, name) {
  await page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, OUT)) })
  console.log(`  ✓ docs/images/${name}.png`)
}

/** 마인드맵 가지를 누른다 (끌지 않고 누름) */
async function tapNode(page, id) {
  await page.locator(`[data-node="${id}"] .bb-node__card`).first().click({ force: true })
  await wait(250)
}

async function startRandom(page) {
  await page.click('.bb-mode--random')
  await wait(300)
  await page.click('.bb-choice--random >> nth=0')
}

await mkdir(OUT, { recursive: true })
console.log('README 화면 캡처')

// ① 시작화면
{
  const page = await open()
  await shot(page, '01-start')
  await page.context().close()
}

// ② 단어 조합: 분야 → 단어 3개 → 창조 → 결과 카드
{
  const page = await open()
  await page.click('.bb-mode--combo')
  await wait(400)
  await page.click('.bb-choice--combo >> nth=0')
  await wait(500)
  await page.click('.bb-words .bb-btn--primary')
  await page.waitForSelector('.bb-result')
  await wait(900)
  await shot(page, '02-combo')
  await page.context().close()
}

// ③ 랜덤 아이디어: 리트리버 로딩 → ④ 마인드맵 → ⑤ 넓히기
{
  const page = await open()
  await startRandom(page)
  await wait(2300) // 답이 와서 찾은 조각이 하나씩 나타나는 중
  await shot(page, '03-retriever')
  await page.waitForSelector('.bb-result')
  await wait(600)
  await page.click('.bb-result .bb-btn--primary')
  await wait(1000)
  await shot(page, '04-mindmap')

  // 귤 가지(n5): 더 뻗기 → 엉뚱하게 → 애 가지(n1)와 잇기
  await tapNode(page, 'n5')
  await page.click('.bb-action >> text=더 뻗기')
  await wait(2000)
  await tapNode(page, 'n5')
  await page.click('.bb-action >> text=엉뚱하게')
  await wait(2600)
  await tapNode(page, 'n5')
  await page.click('.bb-action >> text=잇기')
  await wait(300)
  await tapNode(page, 'n1')
  await wait(2000)
  await page.click('.bb-zoom__btn[aria-label="화면에 맞추기"]')
  await wait(600)
  await tapNode(page, 'n5')
  await wait(400)
  await shot(page, '05-expand')
  await page.context().close()
}

// ⑥ 발표 모드: 난타에서 AI가 읽은 글자를 칠한다
{
  const page = await open({ presenter: true })
  await startRandom(page)
  await wait(2700)
  await shot(page, '06-presenter')
  await page.context().close()
}

// ⑦ 보관함
{
  const page = await open({ archive: true })
  await page.click('.bb-topbar [aria-label="아이디어 보관함 열기"]')
  await wait(700)
  await shot(page, '07-archive')
  await page.context().close()
}

// ⑧ 다크 모드 마인드맵 · ⑨ 다크 시작화면
{
  const page = await open({ dark: true })
  await shot(page, '09-dark-start')
  await startRandom(page)
  await page.waitForSelector('.bb-result')
  await wait(600)
  await page.click('.bb-result .bb-btn--primary')
  await wait(1000)
  await shot(page, '08-dark-mindmap')
  await page.context().close()
}

// ⑩ 넓은 화면
{
  const page = await open({ width: 1280, height: 800 })
  await startRandom(page)
  await page.waitForSelector('.bb-result')
  await wait(600)
  await page.click('.bb-result .bb-btn--primary')
  await wait(1000)
  await shot(page, '10-desktop')
  await page.context().close()
}

// ⑪ 발표 페이지: 왼쪽 슬라이드 + 오른쪽 폰 속 앱. 앱은 발표 페이지 스스로 녹화 답으로 장면을 튼다.
{
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5, colorScheme: 'light', locale: 'ko-KR' })
  const page = await context.newPage()
  await page.goto(`${base}/slides/#6`, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => {
    const state = document.querySelector('.sl-frame')?.contentWindow?.__bbDemo?.state
    return state?.scene === 'presenter' && !state.running
  }, null, { timeout: 30_000 })
  await wait(800)
  await shot(page, '11-slides')
  await context.close()
}

await browser.close()
server.closeAllConnections()
server.close()
console.log('끝')
