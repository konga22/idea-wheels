// [발표 페이지] 장면: 앱을 그 상태로 만들려면 무엇을 차례로 누르는지. 발표 페이지와 README 캡처가 같이 쓴다.
// 장면은 부모 장면에 이어진다. 앱이 지금 부모 장면 그대로면(사람이 손대지 않았으면) 이어서 누르고,
// 아니면 처음부터 다시 열어 부모 장면은 빠르게, 그 장면은 천천히 보여 준다.
// 순수 데이터와 함수라서 node:test에서도 쓴다. 실제로 누르는 일은 demo.js가 한다.

const click = (sel, nth = 0) => ({ do: 'click', sel, nth })
const waitFor = (sel) => ({ do: 'wait', sel })
const tap = (node) => ({ do: 'tap', node })
const action = (label) => ({ do: 'action', label })
const idle = () => ({ do: 'idle' })
const set = (patch) => ({ do: 'set', patch })
const seed = (what) => ({ do: 'seed', what })
const pause = (ms) => ({ do: 'pause', ms })

const LAST_RESULT_MAP = click('.bb-result .bb-btn--primary', -1) // 마지막 결과 카드의 '마인드맵 보기'

/** @type {Record<string, { parent: string | null, steps: { do: string, [key: string]: any }[] }>} */
export const SCENES = {
  // 시작화면
  start: { parent: null, steps: [] },
  // 단어 조합: 음식 개발 → 단어 3개 (창조는 발표자가 누르거나 다음 장면에서)
  words: { parent: 'start', steps: [click('.bb-mode--combo'), click('.bb-choice--combo')] },
  // 창조 → 결과 카드
  combo: { parent: 'words', steps: [click('.bb-words .bb-btn--primary', -1), waitFor('.bb-result')] },
  // 랜덤 아이디어: 프로그램 개발 → 리트리버 로딩 → 결과 카드
  decode: { parent: 'start', steps: [click('.bb-mode--random'), click('.bb-choice--random'), waitFor('.bb-result')] },
  // 같은 흐름을 발표 모드로 (난타에서 읽은 글자를 칠한다)
  presenter: { parent: 'start', steps: [set({ presenter: true }), click('.bb-mode--random'), click('.bb-choice--random'), waitFor('.bb-result')] },
  // 결과 → 마인드맵
  mindmap: { parent: 'presenter', steps: [LAST_RESULT_MAP, pause(600)] },
  // 귤 가지(n5): 더 뻗기 → 엉뚱하게 → 애 가지(n1)와 잇기 → 화면에 맞추기
  expand: {
    parent: 'mindmap',
    steps: [
      tap('n5'), action('더 뻗기'), idle(),
      tap('n5'), action('엉뚱하게'), idle(),
      tap('n5'), action('잇기'), tap('n1'), idle(),
      click('.bb-zoom__btn[aria-label="화면에 맞추기"]'), pause(400), tap('n5'),
    ],
  },
  // 보관함: 녹화 답으로 만든 아이디어 4개를 넣고 서랍을 연다
  archive: { parent: 'start', steps: [seed('archive'), click('.bb-topbar [aria-label="아이디어 보관함 열기"]')] },
}

/** 루트 장면부터 target까지 (target 포함) */
export function chainOf(target) {
  const chain = []
  for (let name = target; name; name = SCENES[name]?.parent ?? null) {
    if (!SCENES[name] || chain.includes(name)) return []
    chain.unshift(name)
  }
  return chain
}

/**
 * 장면을 바꿀 때 무엇을 할지 정한다.
 * - 처음 열 때(current === null): 부모 장면들은 빠르게(fast), target은 천천히
 * - 앱이 target의 조상 장면 그대로면: 남은 장면만 천천히 이어서
 * - 그 밖(사람이 손댔거나 다른 갈래): null → 처음부터 다시 연다
 * @param {string | null} current 앱이 지금 틀어 둔 장면 (처음 열면 null)
 * @param {string} target
 * @param {{ dirty?: boolean }} [opts] dirty: 장면을 튼 뒤 사람이 앱을 만졌는지
 * @returns {{ scene: string, fast: boolean, steps: any[] }[] | null}
 */
export function planScene(current, target, { dirty = false } = {}) {
  const chain = chainOf(target)
  if (chain.length === 0) return null
  if (current === null) return chain.map((scene) => ({ scene, fast: scene !== target, steps: SCENES[scene].steps }))
  const at = chain.indexOf(current)
  if (dirty || at === -1) return null
  return chain.slice(at + 1).map((scene) => ({ scene, fast: false, steps: SCENES[scene].steps }))
}
