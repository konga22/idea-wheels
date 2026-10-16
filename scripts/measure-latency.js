// 모델별 응답 시간 재기 (기술 스펙 6.2, 10. 성능)
// 작업(combo, decode)마다 N번 Claude를 불러 p50 · p90 · 최대 시간과 토큰, 1회 비용을 표로 낸다. 발표 자료에 그대로 쓴다.
// 해독(decode)은 AI가 찾은 조각이 실제 난타 안에 있는지 대조율도 센다. (목표 80% 이상, 기술 스펙 11)
// 결과 표와 실제 응답은 scripts/results/에 저장한다. 품질을 눈으로 비교할 때 쓴다.
//
// 실제 API를 쓰므로 돈이 든다. --yes 없이 돌리면 예상 비용만 보여 주고 끝난다.
//   npm run measure -- --models claude-opus-5-5,claude-haiku-5-5 --runs 10          (예상 비용만)
//   npm run measure -- --models claude-opus-5-5,claude-haiku-5-5 --runs 10 --yes    (실제로 잰다)
//   npm run measure -- --mock --yes                                                  (API 없이 스크립트만 점검)
//   npm run measure -- --models claude-sonnet-5-5 --tasks grow,wild,bridge --runs 3 --yes  (가지 넓히기)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { parseArgs } from 'node:util'
import Anthropic from '@anthropic-ai/sdk'
import { createAnthropicProvider } from '../server/ai/anthropic.js'
import { createMockProvider } from '../server/ai/mock.js'
import { makeMash, mashContains } from '../shared/mash.js'

// 100만 토큰당 달러. 2026-10 기준. 결제 전에 Anthropic 가격 페이지에서 다시 확인한다.
// 캐시 쓰기는 입력값의 1.25배(5분 캐시), 캐시 읽기는 모델마다 따로 정해져 있다.
const PRICES = {
  'claude-opus-5-5': { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.2 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
}
// 예상 비용을 낼 때 쓰는 1회 토큰 수 (스펙 6.2 가정)
const GUESS = { input: 1500, output: 800 }
/** recordingClient가 남긴 마지막 응답 원본 (측정 반복문보다 위에 있어야 한다) */
let lastRaw = null
// 가지 넓히기(grow · wild · bridge)에 쓰는 마인드맵 상황. 10주차 실측에서 Sonnet이 낸 아이디어들이다.
const MAP_CASES = [
  { title: '코드 오류를 귤처럼 한 겹씩 까서 설명해 주는 디버깅 도우미', root: '귤껍질 디버거', branch: '귤 · 껍질 까기', siblings: ['껍질 단계별 원인', '알맹이 해결책'], other: '애 · 애완동물' },
  { title: '레몬 커드를 품은 반숙 계란 모양 초콜릿 디저트', root: '레몬 노른자 초콜릿', branch: '레몬', siblings: ['새콤한 레몬 커드', '레몬 제스트 향 더하기'], other: '누가 쓰나' },
  { title: '폭염·폭우 때 휠체어도 갈 수 있는 쉼터 공원길을 알려 주는 지도 캠페인', root: '기후 약자 공원길', branch: '공원', siblings: ['그늘 쉼터 위치', '휠체어 접근 동선', '턱·경사 제보 지점'], other: '기후' },
]
const TOPICS = ['프로그램 개발', '음식 개발', '공모전 주제', '학교 축제', '동아리 홍보', '환경 캠페인', '편의점 신메뉴', '시험 공부 앱', '반려동물', '지역 시장']

const { values: args } = parseArgs({
  options: {
    models: { type: 'string', default: 'claude-opus-5-5' },
    tasks: { type: 'string', default: 'combo,decode' },
    runs: { type: 'string', default: '10' },
    yes: { type: 'boolean', default: false },
    mock: { type: 'boolean', default: false },
  },
})

const models = args.mock ? ['mock'] : args.models.split(',').map((m) => m.trim()).filter(Boolean)
const tasks = args.tasks.split(',').map((t) => t.trim())
const runs = Math.max(1, Number.parseInt(args.runs, 10) || 10)
const words = JSON.parse(readFileSync(new URL('../public/data/words.json', import.meta.url), 'utf8'))

const calls = models.length * tasks.length * runs
const estimate = models.reduce((sum, model) => sum + callCost(model, { in: GUESS.input, out: GUESS.output }) * tasks.length * runs, 0)
console.log(`모델 ${models.join(', ')} · 작업 ${tasks.join(', ')} · 각 ${runs}번 = 모두 ${calls}번 호출`)
if (!args.mock) console.log(`예상 비용: 약 $${estimate.toFixed(2)} (1회 입력 ${GUESS.input} · 출력 ${GUESS.output} 토큰 가정)`)

if (!args.yes) {
  console.log('\n실제로 재려면 --yes 를 붙여 다시 실행하세요.')
  process.exit(0)
}
if (!args.mock && !process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY가 없어요. .env에 키를 넣고 다시 실행하세요.')
  process.exit(1)
}

const rows = []
const errors = []
const raw = []
for (const model of models) {
  const provider = args.mock
    ? createMockProvider()
    // 실제 걸리는 시간을 그대로 재려고 SDK 재시도는 끄고 오래 기다린다.
    // AI가 낸 원래 답(서버가 고치기 전)도 보려고 클라이언트를 한 겹 감싼다.
    : createAnthropicProvider({ model, client: recordingClient(), log: { warn: (m) => console.warn(`  ${m}`) } })
  for (const task of tasks) {
    const samples = []
    let failures = 0
    for (let i = 0; i < runs; i++) {
      const input = makeInput(task, i)
      const started = performance.now()
      try {
        const { data, meta } = await provider.generate(task, input)
        const pieces = data.fragments ?? (task === 'wild' ? data.children : null)
        const verified = pieces?.filter((f) => mashContains(input.mash, f.jamo)).length ?? 0
        const pairing = task === 'combo' ? wordPairing(input.words) : null
        samples.push({
          ms: performance.now() - started,
          in: meta.inputTokens,
          out: meta.outputTokens,
          cache: meta.cacheReadTokens,
          cacheWrite: meta.cacheWriteTokens,
          retries: (meta.attempts ?? 1) - 1,
          verified,
          fragments: pieces?.length ?? 0,
          pairing,
          input,
          data,
        })
        process.stdout.write('.')
      } catch (err) {
        failures += 1
        errors.push({ model, task, run: i + 1, code: err.code ?? err.message, input })
        process.stdout.write('x')
        console.warn(`\n  ${model} ${task} #${i + 1}: ${err.code ?? err.message}`)
      }
    }
    process.stdout.write('\n')
    rows.push(summarize(model, task, samples, failures))
    raw.push({ model, task, samples })
  }
}

const table = [
  '| 모델 | 작업 | 성공 | p50 | p90 | 최대 | 5초 이하 | 재시도 | 조각 대조 | 단어 짝 (순서 바뀜) | 입력 토큰 (캐시 읽기) | 출력 토큰 | 1회 비용 |',
  '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...rows.map((r) =>
    `| ${r.model} | ${r.task} | ${r.ok}/${r.ok + r.failures} | ${sec(r.p50)} | ${sec(r.p90)} | ${sec(r.max)} | ${r.under5}/${r.ok} | ${r.retries} | ${r.match} | ${r.pairing} | ${r.in + r.cacheWrite + r.cache} (${r.cache}) | ${r.out} | ${r.cost} |`),
].join('\n')
console.log(`\n${table}`)

// 결과 저장: 표(.md)와 실제 응답(.json)
const now = new Date()
const stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()].map((n) => String(n).padStart(2, '0')).join('')
const dir = new URL('./results/', import.meta.url)
mkdirSync(dir, { recursive: true })
const ideas = raw.flatMap(({ model, task, samples }) =>
  samples.map((s, i) => `- ${model} · ${task} #${i + 1} (${sec(s.ms)}) — ${describe(task, s)}`))
writeFileSync(new URL(`latency-${stamp}.md`, dir), `# 응답 시간 측정 ${new Date().toLocaleString('ko-KR')}\n\n${table}\n\n## 나온 아이디어\n\n${ideas.join('\n')}\n`)
writeFileSync(new URL(`latency-${stamp}.json`, dir), JSON.stringify({ rows, errors, raw }, null, 2))
console.log(`\n저장: scripts/results/latency-${stamp}.md, .json`)

/** 마지막 응답 원본을 남겨 두는 클라이언트 */
function recordingClient() {
  const real = new Anthropic({ timeout: 60_000, maxRetries: 0 })
  return {
    messages: {
      async create(params, options) {
        lastRaw = await real.messages.create(params, options)
        return lastRaw
      },
    },
  }
}

/** AI가 word1~3에 적은 단어가 입력 단어와 몇 개 맞는지, 자리가 바뀐 건 몇 개인지 */
function wordPairing(words) {
  try {
    const out = JSON.parse(lastRaw.content.find((b) => b.type === 'text').text)
    const said = [out.word1, out.word2, out.word3].map((b) => String(b?.word ?? '').replace(/\s+/g, ''))
    const want = words.map((w) => w.replace(/\s+/g, ''))
    return {
      matched: want.filter((w) => said.includes(w)).length,
      moved: want.filter((w, i) => said.includes(w) && said[i] !== w).length,
    }
  } catch {
    return null
  }
}

function makeInput(task, i) {
  if (task === 'combo') {
    const category = words.categories[i % words.categories.length]
    const pool = [...category.words]
    const picked = Array.from({ length: 3 }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
    return { category: category.name, words: picked }
  }
  if (task === 'grow' || task === 'wild' || task === 'bridge') {
    const c = MAP_CASES[i % MAP_CASES.length]
    if (task === 'bridge') return { idea: { title: c.title }, a: { path: [c.root, c.branch] }, b: { path: [c.root, c.other] } }
    const input = { idea: { title: c.title }, path: [c.root, c.branch], siblings: c.siblings }
    return task === 'wild' ? { ...input, mash: makeMash() } : input
  }
  return { topic: TOPICS[i % TOPICS.length], mash: makeMash() }
}

/** 결과 파일에 적을 한 줄 요약 */
function describe(task, s) {
  const { data, input } = s
  const mark = (label) => (label.endsWith('…') ? ' (잘림)' : '')
  if (task === 'grow') return `${input.path.at(-1)} → ${data.children.map((c) => `${c.label}${mark(c.label)}`).join(' / ')}  \n  이미 있던 가지: ${input.siblings.join(', ')}`
  if (task === 'wild') return `${input.path.at(-1)} → ${data.children.map((c) => `${c.jamo}→${c.label}${mark(c.label)}${mashContains(input.mash, c.jamo) ? '' : ' (난타에 없음)'}`).join(' / ')}  \n  난타 ${input.mash}`
  if (task === 'bridge') return `${input.a.path.at(-1)} × ${input.b.path.at(-1)} → ${data.label}${mark(data.label)}  \n  ${data.summary}`
  const head = data.idea.title
  return data.fragments
    ? `${head}  \n  조각: ${data.fragments.map((f) => `${f.jamo}→${f.label}${mashContains(input.mash, f.jamo) ? '' : ' (난타에 없음)'}`).join(', ')} · 난타 ${input.mash}`
    : `${head}  \n  단어: ${input.words.join(', ')} (${input.category})`
}

function summarize(model, task, samples, failures) {
  const ms = samples.map((s) => s.ms).sort((a, b) => a - b)
  const avg = (key) => (samples.length ? Math.round(samples.reduce((sum, s) => sum + s[key], 0) / samples.length) : 0)
  return {
    model,
    task,
    ok: samples.length,
    failures,
    p50: percentile(ms, 0.5),
    p90: percentile(ms, 0.9),
    max: ms.at(-1),
    under5: ms.filter((v) => v <= 5000).length,
    retries: samples.reduce((sum, s) => sum + s.retries, 0),
    pairing: task === 'combo' && samples.some((s) => s.pairing)
      ? `${samples.reduce((sum, s) => sum + (s.pairing?.matched ?? 0), 0)}/${samples.length * 3} (${samples.reduce((sum, s) => sum + (s.pairing?.moved ?? 0), 0)})`
      : '-',
    match: (task === 'decode' || task === 'wild') && samples.length
      ? `${Math.round((100 * samples.reduce((sum, s) => sum + s.verified, 0)) / samples.reduce((sum, s) => sum + s.fragments, 0))}%`
      : '-',
    in: avg('in'),
    out: avg('out'),
    cache: avg('cache'),
    cacheWrite: avg('cacheWrite'),
    cost: PRICES[model] ? `$${(samples.reduce((sum, s) => sum + callCost(model, s), 0) / Math.max(1, samples.length)).toFixed(4)}` : '-',
  }
}

function percentile(sorted, p) {
  if (!sorted.length) return undefined
  return sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)]
}

/** @param {{ in: number, out: number, cache?: number, cacheWrite?: number }} tokens */
function callCost(model, tokens) {
  const price = PRICES[model]
  if (!price) return 0
  const { in: input, out, cache = 0, cacheWrite = 0 } = tokens
  return (input * price.input + cacheWrite * price.cacheWrite + cache * price.cacheRead + out * price.output) / 1_000_000
}

function sec(ms) {
  return ms == null ? '-' : `${(ms / 1000).toFixed(1)}초`
}
