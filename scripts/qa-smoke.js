// QA 스모크: npm run qa → docs/qa/<날짜>/ 에 스크린샷 · results.json · REPORT.md
// 실제 서버(예시 응답 모드)를 띄우고 Chrome으로 사용자가 누르는 순서대로 기능을 눌러 본다.
// 항목마다 "기대 결과"를 코드로 확인해 PASS/FAIL을 적고, 그 순간 화면을 찍어 증거로 남긴다.
// AI 답은 mock이라 크레딧이 들지 않는다. 진짜 Claude 답의 품질은 이 스크립트가 확인하지 않는다.
//
// Chrome 위치: 기본은 설치된 Chrome(channel: 'chrome'). 다른 브라우저는 CHROME_PATH=/경로/chrome
import { chromium } from 'playwright-core'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createApp } from '../server/app.js'
import { createMockProvider } from '../server/ai/mock.js'

const ROOT = new URL('..', import.meta.url)
const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
const OUT = new URL(`docs/qa/${day}/`, ROOT)
const IMG = new URL('images/', OUT)
const quiet = { info() {}, warn() {}, error() {} }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const git = (cmd) => { try { return execSync(`git ${cmd}`, { cwd: fileURLToPath(ROOT) }).toString().trim() } catch { return '?' } }

const app = createApp({ provider: createMockProvider({ delayMs: [200, 400] }), version: 'qa', log: quiet })
const server = await new Promise((resolve, reject) => {
  const s = app.listen(0, '127.0.0.1', (err) => (err ? reject(err) : resolve(s)))
})
const base = `http://127.0.0.1:${server.address().port}`

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
await mkdir(IMG, { recursive: true })

const results = []
let n = 0
/** 항목 하나: fn이 throw하지 않으면 PASS. 끝난 순간 화면을 찍는다. */
async function check(page, area, step, expected, fn) {
  const id = `QA-${String(++n).padStart(2, '0')}`
  const row = { id, area, step, expected, result: 'PASS', note: '', shot: `images/${id}.png` }
  try {
    const note = await fn()
    if (note) row.note = String(note)
  } catch (err) {
    row.result = 'FAIL'
    row.note = err.message.split('\n')[0].slice(0, 200)
  }
  try { await page.screenshot({ path: fileURLToPath(new URL(row.shot, OUT)) }) } catch { row.shot = '' }
  results.push(row)
  console.log(`  ${row.result === 'PASS' ? '✓' : '✗'} ${id} ${area} — ${step}${row.note ? ` (${row.note})` : ''}`)
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg) }

async function open({ dark = false, width = 390, height = 844 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: dark ? 'dark' : 'light', locale: 'ko-KR', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(`${m.text()} @ ${new URL(m.location().url || base).pathname}`) })
  await page.goto(base, { waitUntil: 'networkidle' })
  return page
}
const nodes = (page) => page.locator('[data-node]').count()
async function tapNode(page, id) {
  await page.locator(`[data-node="${id}"] .bb-node__card`).first().click({ force: true })
  await wait(250)
}
async function firstChildId(page) {
  return page.locator('[data-node]:not([data-node="r"])').first().getAttribute('data-node')
}
async function toMindmap(page) {
  await page.waitForSelector('.bb-result', { timeout: 15_000 })
  await wait(400)
  await page.click('.bb-result .bb-btn--primary')
  await page.waitForSelector('[data-node]', { timeout: 5_000 })
  await wait(600)
}

console.log(`QA 스모크 → docs/qa/${day}/`)

// ── 서버 ──
{
  const page = await open()
  await check(page, '서버', 'GET /api/health 호출', 'HTTP 200, ok: true, status: ok', async () => {
    const res = await page.request.get(`${base}/api/health`)
    const body = await res.json()
    expect(res.status() === 200 && body.ok && body.data.status === 'ok', `응답 ${res.status()} ${JSON.stringify(body)}`)
    return `provider=${body.data.provider}`
  })
  await check(page, '서버', '빈 주제로 POST /api/ideas/random', '400대 오류와 안내 메시지 (서버가 죽지 않음)', async () => {
    const res = await page.request.post(`${base}/api/ideas/random`, { data: { topic: '', mash: '' } })
    expect(res.status() >= 400 && res.status() < 500, `상태 ${res.status()}`)
    return `HTTP ${res.status()}`
  })
  await check(page, '시작화면', '첫 화면 열기', '두 가지 모드(단어 조합 · 난반사 랜덤) 버튼이 보임', async () => {
    expect(await page.locator('.bb-mode--combo').isVisible(), '단어 조합 버튼 없음')
    expect(await page.locator('.bb-mode--random').isVisible(), '난반사 랜덤 버튼 없음')
  })
  // 브라우저는 파비콘을 처음 한 번만 요청하므로, 첫 화면에서만 잡히는 오류가 있다
  await check(page, '오류', '첫 화면을 여는 동안 콘솔 오류', '브라우저 콘솔 오류 0건', async () => {
    await wait(500)
    expect(page.errors.length === 0, page.errors.join(' | '))
  })
  await page.context().close()
}

// ── 단어 조합 ──
{
  const page = await open()
  let before = ''
  await check(page, '단어 조합', '분야 고르기', '단어 3개가 뽑힘', async () => {
    await page.click('.bb-mode--combo')
    await wait(300)
    await page.click('.bb-choice--combo >> nth=0')
    await page.waitForSelector('.bb-words', { timeout: 5_000 })
    await wait(400)
    before = (await page.locator('.bb-words').innerText()).trim()
    expect(before.length > 0, '단어가 비어 있음')
  })
  await check(page, '단어 조합', '다시 뽑기', '단어가 바뀜', async () => {
    await page.click('.bb-words >> text=다시 뽑기')
    await wait(600)
    const after = (await page.locator('.bb-words').last().innerText()).trim()
    expect(after !== before, '단어가 그대로임')
  })
  await check(page, '단어 조합', '창조', '아이디어 결과 카드가 나옴', async () => {
    await page.locator('.bb-words .bb-btn--primary').last().click()
    await page.waitForSelector('.bb-result', { timeout: 15_000 })
    await wait(500)
  })
  await check(page, '단어 조합', '결과 → 마인드맵', '마인드맵에 가지가 2개 이상', async () => {
    await page.click('.bb-result .bb-btn--primary')
    await page.waitForSelector('[data-node]', { timeout: 5_000 })
    await wait(600)
    const c = await nodes(page)
    expect(c >= 2, `가지 ${c}개`)
    return `가지 ${c}개`
  })
  await check(page, '오류', '단어 조합 흐름 동안 콘솔 오류', '브라우저 콘솔 오류 0건', async () => {
    expect(page.errors.length === 0, page.errors.join(' | '))
  })
  await page.context().close()
}

// ── 난반사 랜덤 + 마인드맵 편집 ──
{
  const page = await open()
  await check(page, '난반사 랜덤', '주제 고르기 → 리트리버 난타', '로딩(리트리버) 뒤 결과 카드가 나옴', async () => {
    await page.click('.bb-mode--random')
    await wait(300)
    await page.click('.bb-choice--random >> nth=0')
    await page.waitForSelector('.bb-result', { timeout: 15_000 })
    await wait(500)
  })
  await check(page, '마인드맵', '결과 → 마인드맵', '가지가 그려짐', async () => {
    await page.click('.bb-result .bb-btn--primary')
    await page.waitForSelector('[data-node]', { timeout: 5_000 })
    await wait(600)
    return `가지 ${await nodes(page)}개`
  })

  const target = await firstChildId(page)
  let count = await nodes(page)
  await check(page, '가지 넓히기', '가지 고르기 → 더 뻗기', '가지 수가 늘어남', async () => {
    await tapNode(page, target)
    await page.click('.bb-action >> text=더 뻗기')
    await wait(1500)
    const c = await nodes(page)
    expect(c > count, `${count} → ${c}`)
    const msg = `${count} → ${c}`
    count = c
    return msg
  })
  await check(page, '가지 넓히기', '엉뚱하게', '가지 수가 늘어남', async () => {
    await tapNode(page, target)
    await page.click('.bb-action >> text=엉뚱하게')
    await wait(2500)
    const c = await nodes(page)
    expect(c > count, `${count} → ${c}`)
    const msg = `${count} → ${c}`
    count = c
    return msg
  })
  await check(page, '가지 넓히기', '직접 쓰기로 "QA 가지" 추가', '"QA 가지"라는 가지가 생김', async () => {
    await tapNode(page, target)
    await page.click('.bb-action >> text=직접 쓰기')
    await page.fill('#bb-sheet', 'QA 가지')
    await page.click('.bb-sheet button[type=submit]')
    await wait(600)
    expect(await page.locator('[data-node]', { hasText: 'QA 가지' }).count() > 0, '가지가 안 보임')
    count = await nodes(page)
  })
  await check(page, '가지 넓히기', '잇기 (두 가지 연결)', '연결 아이디어 가지가 생김', async () => {
    const ids = await page.locator('[data-node]:not([data-node="r"])').evaluateAll((els) => els.map((e) => e.dataset.node))
    const other = ids.find((id) => id !== target)
    await tapNode(page, target)
    await page.click('.bb-action >> text=잇기')
    await wait(300)
    await tapNode(page, other)
    await wait(1500)
    const c = await nodes(page)
    expect(c > count, `${count} → ${c}`)
    count = c
  })
  await check(page, '가지 편집', '"QA 가지" 이름 고치기 → "QA 수정"', '이름이 바뀜', async () => {
    const id = await page.locator('[data-node]', { hasText: 'QA 가지' }).first().getAttribute('data-node')
    await tapNode(page, id)
    await page.click('.bb-actions__grid .bb-action >> nth=-1') // 더보기
    await wait(200)
    await page.click('.bb-menu__item >> text=이름 고치기')
    await page.fill('#bb-sheet', 'QA 수정')
    await page.click('.bb-sheet button[type=submit]')
    await wait(500)
    expect(await page.locator('[data-node]', { hasText: 'QA 수정' }).count() > 0, '이름이 안 바뀜')
  })
  await check(page, '가지 편집', '"QA 수정" 지우기', '그 가지가 사라짐', async () => {
    const id = await page.locator('[data-node]', { hasText: 'QA 수정' }).first().getAttribute('data-node')
    await tapNode(page, id)
    await page.click('.bb-actions__grid .bb-action >> nth=-1')
    await wait(200)
    await page.click('.bb-menu__item >> text=지우기')
    await wait(500)
    expect(await page.locator('[data-node]', { hasText: 'QA 수정' }).count() === 0, '아직 남아 있음')
  })
  await check(page, '가지 편집', '가지 접기', '하위 가지가 화면에서 줄어듦', async () => {
    const before = await page.locator('[data-node]:visible').count()
    await tapNode(page, target)
    await page.click('.bb-actions__grid .bb-action >> nth=-1')
    await wait(200)
    await page.click('.bb-menu__item >> text=가지 접기')
    await wait(600)
    const after = await page.locator('[data-node]:visible').count()
    expect(after < before, `${before} → ${after}`)
    return `${before} → ${after}`
  })

  await check(page, '보관함', '보관함에 저장', '저장 안내가 뜨고 보관함에 1개 이상', async () => {
    await page.click('[aria-label="보관함에 저장"]')
    await wait(600)
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bb.v1.index') || '[]').length)
    expect(saved >= 1, `보관함 ${saved}개`)
  })
  await check(page, '보관함', '새로고침 후에도 남아 있음', '새로고침 뒤 보관함 개수 그대로', async () => {
    await page.reload({ waitUntil: 'networkidle' })
    await wait(600)
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bb.v1.index') || '[]').length)
    expect(saved >= 1, `보관함 ${saved}개`)
    await page.click('.bb-topbar [aria-label="아이디어 보관함 열기"]')
    await wait(600)
  })
  await page.context().close()
}

// ── 내보내기 · 공유 링크 ──
{
  const page = await open()
  await page.click('.bb-mode--random')
  await wait(300)
  await page.click('.bb-choice--random >> nth=0')
  await toMindmap(page)

  await check(page, '내보내기', '이미지로 내려받기', '내려받은 파일이 PNG 이미지', async () => {
    await page.click('[aria-label="내보내기"]')
    await wait(200)
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10_000 }), page.click('.bb-menu__item >> text=이미지로 내려받기')])
    const file = fileURLToPath(new URL('images/export-sample.png', OUT))
    await dl.saveAs(file)
    const head = (await readFile(file)).subarray(0, 8).toString('hex')
    expect(head === '89504e470d0a1a0a', `PNG가 아님 (${head})`)
    // 헤드리스 Chromium은 한글 파일 이름을 'download'로 바꿔 줄 때가 있어, 이름은 사람이 확인한다 (M-07)
    return `파일 이름(헤드리스): ${dl.suggestedFilename()}`
  })
  let url = ''
  await check(page, '공유', '보기 전용 링크 복사', '클립보드에 #s= 링크가 담김', async () => {
    await page.click('[aria-label="내보내기"]')
    await wait(200)
    await page.click('.bb-menu__item >> text=보기 전용 링크 복사')
    await wait(500)
    url = await page.evaluate(() => navigator.clipboard.readText())
    expect(url.includes('#s='), url.slice(0, 80))
    return `링크 길이 ${url.length}자`
  })
  await check(page, '공유', '복사한 링크를 새 창에서 열기', '"보기 전용 마인드맵" 안내와 가지가 보임', async () => {
    const p2 = await page.context().newPage()
    await p2.goto(url.replace(/^https?:\/\/[^/]+/, base), { waitUntil: 'networkidle' })
    await wait(800)
    expect(await p2.locator('.bb-shared').isVisible(), '보기 전용 안내 없음')
    expect(await p2.locator('[data-node]').count() >= 2, '가지 없음')
    const shared = `images/QA-${String(n).padStart(2, '0')}-shared.png`
    await p2.screenshot({ path: fileURLToPath(new URL(shared, OUT)) })
    await p2.close()
    return `새 창 화면: ${shared}`
  })
  await page.context().close()
}

// ── 화면 · 발표 ──
{
  const page = await open({ dark: true })
  await check(page, '화면', '다크 모드 시작화면', '배경이 어두운 색', async () => {
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    const [r, g, b] = bg.match(/\d+/g).map(Number)
    expect((r + g + b) / 3 < 100, bg)
    return bg
  })
  await page.context().close()
}
{
  const page = await open({ width: 1280, height: 800 })
  await check(page, '화면', '넓은 화면(1280×800)에서 랜덤 → 마인드맵', '가로 스크롤 없이 마인드맵이 그려짐', async () => {
    await page.click('.bb-mode--random')
    await wait(300)
    await page.click('.bb-choice--random >> nth=0')
    await toMindmap(page)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(!overflow, '가로 스크롤이 생김')
  })
  await page.context().close()
}
{
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, locale: 'ko-KR' })
  const page = await context.newPage()
  await check(page, '발표 페이지', '/slides 열기', '슬라이드와 폰 속 앱(iframe)이 뜸', async () => {
    await page.goto(`${base}/slides/`, { waitUntil: 'networkidle' })
    await wait(1500)
    expect(await page.locator('.sl-frame').count() === 1, '폰 화면(iframe) 없음')
  })
  await context.close()
}

await browser.close()
server.closeAllConnections()
server.close()

// ── 결과 기록 ──
const pass = results.filter((r) => r.result === 'PASS').length
const env = {
  date: new Date().toISOString(),
  commit: git('rev-parse --short HEAD'),
  branch: git('rev-parse --abbrev-ref HEAD'),
  node: process.version,
  browser: browser.version?.() ?? '?',
  ai: 'mock (예시 응답 모드)',
}
await writeFile(new URL('results.json', OUT), JSON.stringify({ env, total: results.length, pass, results }, null, 2) + '\n')

const tmpl = await readFile(new URL('docs/qa/TEMPLATE.md', ROOT), 'utf8').catch(() => '')
const table = ['| ID | 영역 | 해 본 것 | 기대 결과 | 자동 확인 | 메모 | 화면 |', '|---|---|---|---|---|---|---|',
  ...results.map((r) => `| ${r.id} | ${r.area} | ${r.step} | ${r.expected} | ${r.result === 'PASS' ? '✅ PASS' : '❌ FAIL'} | ${r.note.replace(/\|/g, '\\|')} | ${r.shot ? `[보기](${r.shot})` : ''} |`)].join('\n')
const report = `# QA 결과 — ${day}

> 이 문서의 "자동 확인" 칸은 \`npm run qa\`(scripts/qa-smoke.js)가 Chrome으로 앱을 직접 눌러 보고 채운 결과예요.
> AI 답은 예시 응답(mock)이라 **진짜 Claude 답의 품질은 확인하지 않았어요.** 사람이 직접 해 본 결과는 아래 "직접 확인" 표에 따로 적어요.

## 환경

| 항목 | 값 |
|---|---|
| 실행 시각 (UTC) | ${env.date} |
| 커밋 | \`${env.commit}\` (${env.branch}) |
| Node.js | ${env.node} |
| 브라우저 | Chromium ${env.browser} (headless) |
| AI | ${env.ai} |

## 자동 확인 결과: ${pass} / ${results.length} 통과

${table}

내려받은 PNG 예시: [images/export-sample.png](images/export-sample.png) · 원자료: [results.json](results.json)

${tmpl}`
await writeFile(new URL('REPORT.md', OUT), report)
console.log(`\n${pass} / ${results.length} 통과 → docs/qa/${day}/REPORT.md`)
process.exitCode = pass === results.length ? 0 : 1
