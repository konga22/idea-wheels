// [발표 페이지] 녹화된 AI 답 (public/data/demo-answers.json)
// 2026-10-17 측정 때 Sonnet 5.5가 실제로 낸 답이다. 발표 페이지(/slides)의 앱 화면과 README 화면 캡처가 쓴다.
// 순수 함수라서 node(테스트 · 캡처 스크립트)에서도 쓴다. 그런데 shared/ 의 자리가 둘이 다르다.
// - node: 저장소의 public/js/demo/ 기준 ../../../shared/
// - 브라우저: 서버가 /js/ 옆에 /shared/ 로 내준다 → ../../shared/
//   (예전처럼 ../../../shared/ 를 쓰면 주소 맨 앞까지 올라가서, 수업 서버의 /team1/ 아래에서는 엉뚱한 곳을 부른다)
const { mashContains } = await import(
  typeof window === 'undefined' ? '../../../shared/mash.js' : new URL('../../shared/mash.js', import.meta.url).href
)
import { createMap } from '../team/mindmap/model.js'
import { toRecord } from '../team/archive.js'

const META = { provider: 'anthropic', model: 'claude-sonnet-5-5', promptVersion: 'recorded' }

// words.json의 분야 이름 → id (녹화 답에는 서버에 보낸 이름만 있다)
export const CATEGORY_IDS = { '음식 개발': 'food', '프로그램 개발': 'program', '공모전 주제': 'contest' }

const pathKey = (path) => path.join(' › ')

/**
 * 요청 → 녹화 답을 찾는 열쇠. 서버에 보내는 본문이 같으면 같은 열쇠가 나온다.
 * 잇기는 어느 쪽을 먼저 골랐는지와 상관없이 같은 열쇠다.
 * @returns {string | null}
 */
export function answerKey(path, body) {
  try {
    if (path === '/ideas/combo') return `combo|${body.category}|${body.words.join(',')}`
    if (path === '/ideas/random') return `random|${body.topic}|${body.mash}`
    if (path === '/map/grow') return `grow|${pathKey(body.path)}`
    if (path === '/map/wild') return `wild|${pathKey(body.path)}|${body.mash}`
    if (path === '/map/bridge') return `bridge|${[pathKey(body.a.path), pathKey(body.b.path)].sort().join('|')}`
  } catch {
    // 본문 모양이 다르면 녹화 답이 없는 것으로 본다.
  }
  return null
}

const withVerified = (mash, pieces) => pieces.map((p) => ({ ...p, verified: mashContains(mash, p.jamo) }))

/**
 * 녹화 답 묶음을 만든다.
 * @param {any} fx demo-answers.json 내용
 */
export function createRecorded(fx) {
  /** @type {Map<string, { data: any, latencyMs: number }>} */
  const answers = new Map()
  const wordSets = [] // [{ category, words }] 단어 조합에 쓴 단어
  const topics = new Map() // 주제 → 난타
  const wilds = new Map() // 가지 경로 → 난타

  const put = (path, input, data, latencyMs) =>
    answers.set(answerKey(path, input), { data: { ...data, meta: { ...META, latencyMs } }, latencyMs })

  const isDecode = (sample) => Boolean(sample.data.fragments)
  for (const sample of [fx.combo, ...fx.archive.filter((a) => !isDecode(a))]) {
    put('/ideas/combo', sample.input, sample.data, sample.latencyMs)
    wordSets.push(sample.input)
  }
  for (const sample of [fx.decode, ...fx.archive.filter(isDecode)]) {
    const { topic, mash } = sample.input
    put('/ideas/random', sample.input, { ...sample.data, fragments: withVerified(mash, sample.data.fragments) }, sample.latencyMs)
    topics.set(topic, mash)
  }
  put('/map/grow', fx.grow.input, fx.grow.data, fx.grow.latencyMs)
  put('/map/wild', fx.wild.input, { children: withVerified(fx.wild.input.mash, fx.wild.data.children) }, fx.wild.latencyMs)
  wilds.set(pathKey(fx.wild.input.path), fx.wild.input.mash)
  put('/map/bridge', fx.bridge.input, fx.bridge.data, fx.bridge.latencyMs)

  return {
    /**
     * 이 요청의 녹화 답. 없으면 null
     * @returns {{ data: any, latencyMs: number } | null}
     */
    answer(path, body) {
      const hit = answers.get(answerKey(path, body))
      return hit ? structuredClone(hit) : null
    },

    /** 이 분야로 녹화해 둔 단어 3개 중 avoid(방금 나온 단어)와 겹치지 않는 첫 묶음. 없으면 null */
    pickWords(label, avoid = []) {
      const set = wordSets.find((s) => s.category === label && !s.words.some((w) => avoid.includes(w)))
      return set ? [...set.words] : null
    },

    /** 이 주제로 녹화할 때 쓴 난타. 없으면 null */
    topicMash: (topic) => topics.get(topic) ?? null,

    /** 이 가지에서 '엉뚱하게'를 녹화할 때 쓴 난타. 없으면 null */
    wildMash: (path) => wilds.get(pathKey(path)) ?? null,
  }
}

/**
 * 보관함 장면에 넣어 둘 아이디어. 첫 번째는 맨 위에 고정한다.
 * @param {any} fx demo-answers.json 내용
 * @param {number} [now] 가장 최근 아이디어의 시각. 하나씩 하루 전으로 간다.
 * @returns {{ index: any[], records: any[] }}
 */
export function archiveRecords(fx, now = Date.now()) {
  const records = fx.archive.map((sample, i) => {
    const random = Boolean(sample.data.fragments)
    const fragments = random ? withVerified(sample.input.mash, sample.data.fragments) : undefined
    const source = random
      ? { topic: sample.input.topic, mash: sample.input.mash, fragments }
      : { categoryId: CATEGORY_IDS[sample.input.category] ?? null, label: sample.input.category, known: sample.input.category in CATEGORY_IDS, words: sample.input.words }
    const result = { kind: random ? 'random' : 'combo', idea: sample.data.idea, seed: sample.data.seed, meta: { ...META }, source }
    const map = createMap({ id: `demo${i}`, ...result, fragments })
    return toRecord({ id: `i_demo${i}`, result, map, pinned: i === 0, now: now - i * 86_400_000 })
  })
  const index = records.map((r) => ({ id: r.id, title: r.title, kind: r.kind, updatedAt: r.updatedAt, pinned: r.pinned }))
  return { index, records }
}
