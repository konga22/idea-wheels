// [발표 페이지] /slides 오른쪽 폰 안에서 도는 앱. 주소: /?demo=1&scene=<장면>[&ai=live]
// - 저장소는 bb.demo.v1.* 를 따로 써서 진짜 보관함 · 대화를 건드리지 않는다. 열 때마다 비운다 (테마만 남긴다).
// - 기본은 녹화된 Sonnet 답(answers.js)으로 답한다. 녹화에 없는 요청은 서버에 'x-bb-ai: mock'을 붙여
//   예시 응답을 받는다. 그래서 크레딧을 쓰지 않는다. ai=live면 서버가 평소처럼 답한다 (키가 있으면 진짜 Claude).
// - 장면(scenes.js)은 실제 버튼을 차례로 눌러 만든다. 발표 페이지가 postMessage로 장면을 바꾼다.
//     발표 페이지 → 앱: { type: 'bb-demo', cmd: 'goto', scene, fresh? } · { type: 'bb-demo', cmd: 'theme' }
//     앱 → 발표 페이지: { type: 'bb-demo', event: 'ready' | 'scene' | 'key', ... }
import { setStoragePrefix, save } from '../core/storage.js'
import { useReplay } from '../core/api.js'
import { applyTheme } from '../core/theme.js'
import { createRecorded, archiveRecords } from './answers.js'
import { planScene } from './scenes.js'

const PREFIX = 'bb.demo.v1.'
// 녹화 답을 돌려주기 전에 기다리는 시간. 천천히 보여 줄 때는 AI가 생각하는 모습이 보일 만큼, 빠르게 넘길 때는 짧게.
const LIVE_DELAY_MS = { '/ideas/combo': 1600, '/ideas/random': 1800 }
const LIVE_DELAY_DEFAULT_MS = 1300
const FAST_DELAY_MS = 120
const STEP_GAP_MS = { live: 450, fast: 60 }
const STEP_TIMEOUT_MS = 12_000
const NAV_KEYS = new Set(['PageDown', 'PageUp', 'ArrowLeft', 'ArrowRight'])

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * 앱이 그려지기 전에 부른다. 저장소를 바꾸고 녹화 답을 불러온다.
 * @returns {Promise<{ hooks: { pickWords?: Function, topicMash?: Function, wildMash?: Function }, attach: (store: any) => void }>}
 */
export async function startDemo() {
  const params = new URLSearchParams(window.location.search)
  const live = params.get('ai') === 'live'
  setStoragePrefix(PREFIX)
  resetStorage()

  const fx = await fetch(new URL('../../data/demo-answers.json', import.meta.url)).then((res) => res.json()).catch(() => null)
  const recorded = fx ? createRecorded(fx) : null
  let speed = 'live'

  if (!live) {
    useReplay({
      answer(method, path, body) {
        if (method === 'GET' && path === '/health') return { data: { status: 'ok', provider: 'replay', model: 'claude-sonnet-5-5' }, delayMs: 0 }
        const hit = method === 'POST' ? recorded?.answer(path, body) : null
        if (!hit) return null
        return { data: hit.data, delayMs: speed === 'fast' ? FAST_DELAY_MS : (LIVE_DELAY_MS[path] ?? LIVE_DELAY_DEFAULT_MS) }
      },
      headers: { 'x-bb-ai': 'mock' },
    })
  }

  const hooks = live || !recorded ? {} : { pickWords: recorded.pickWords, topicMash: recorded.topicMash, wildMash: recorded.wildMash }

  function attach(store) {
    const inFrame = window.parent !== window
    const post = (message) => inFrame && window.parent.postMessage({ type: 'bb-demo', ...message }, window.location.origin)

    let current = null // 다 튼 장면
    let running = null // 지금 트는 장면
    let dirty = false // 장면을 튼 뒤 사람이 앱을 만졌는지
    let failed = false

    // README 캡처 스크립트가 장면이 끝났는지 본다.
    window.__bbDemo = { get state() { return { scene: current, running, failed } } }

    async function play(target, plan) {
      running = target
      failed = false
      post({ event: 'scene', scene: target, state: 'running' })
      try {
        for (const part of plan) {
          speed = part.fast ? 'fast' : 'live'
          for (const step of part.steps) {
            await runStep(step)
            await sleep(STEP_GAP_MS[speed])
          }
          current = part.scene
        }
      } catch (err) {
        failed = true
        console.warn('[demo] 장면을 끝까지 틀지 못했어요:', target, err?.message)
      } finally {
        speed = 'live'
        running = null
        dirty = false
        post({ event: 'scene', scene: target, state: failed ? 'failed' : 'done' })
      }
    }

    function goto(target, { fresh = false } = {}) {
      const plan = fresh || running ? null : planScene(current, target, { dirty })
      if (plan) return play(target, plan)
      const url = new URL(window.location.href)
      url.searchParams.set('scene', target)
      window.location.replace(url)
    }

    async function runStep(step) {
      if (step.do === 'click') return (await until(() => enabled(nth(step.sel, step.nth)))).click()
      if (step.do === 'wait') return until(() => document.querySelector(step.sel))
      if (step.do === 'idle') return until(() => !store.get().busy)
      if (step.do === 'pause') return sleep(step.ms)
      if (step.do === 'set') return store.set(step.patch)
      if (step.do === 'action') {
        const button = await until(() => enabled([...document.querySelectorAll('.bb-action')].find((b) => b.textContent.includes(step.label) && b.getClientRects().length > 0)))
        return button.click()
      }
      if (step.do === 'tap') {
        // 마인드맵 가지는 Enter로도 고를 수 있다 (gestures.js)
        const node = await until(() => document.querySelector(`[data-node="${step.node}"]`))
        return node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      }
      if (step.do === 'seed' && step.what === 'archive' && fx) {
        const { index, records } = archiveRecords(fx)
        for (const record of records) save(`idea.${record.id}`, record)
        return save('index', index)
      }
      throw new Error(`모르는 단계: ${step.do}`)
    }

    // 사람이 앱을 만지면 다음 장면은 처음부터 다시 연다. 장면이 누르는 클릭은 isTrusted가 false다.
    const touched = (e) => {
      if (e.isTrusted && !(e.type === 'keydown' && NAV_KEYS.has(e.key))) dirty = true
    }
    window.addEventListener('pointerdown', touched, true)
    window.addEventListener('keydown', touched, true)

    // 앱 안에 포커스가 있어도 슬라이드는 넘어가야 한다. 글을 쓰는 중이거나 마인드맵을 움직일 때는 빼고.
    // 장면을 트는 동안에는 사람이 앱을 쓰는 게 아니므로 늘 넘긴다.
    window.addEventListener('keydown', (e) => {
      if (!e.isTrusted || !NAV_KEYS.has(e.key) || !(running || forwardable(e.target, e.key))) return
      e.preventDefault()
      post({ event: 'key', key: e.key })
    })

    window.addEventListener('message', (e) => {
      if (e.origin !== window.location.origin || e.source !== window.parent || e.data?.type !== 'bb-demo') return
      if (e.data.cmd === 'goto' && typeof e.data.scene === 'string') goto(e.data.scene, { fresh: Boolean(e.data.fresh) })
      if (e.data.cmd === 'theme') applyTheme()
    })

    const first = params.get('scene')
    post({ event: 'ready', scene: first })
    if (first) {
      const plan = planScene(null, first)
      if (plan) play(first, plan)
    }
  }

  return { hooks, attach }
}

/** 지난번 발표 화면이 남긴 것을 지운다. 테마만 남긴다. */
function resetStorage() {
  try {
    const theme = JSON.parse(localStorage.getItem(`${PREFIX}settings`) || '{}').theme
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX)) localStorage.removeItem(key)
    }
    if (theme) localStorage.setItem(`${PREFIX}settings`, JSON.stringify({ theme }))
  } catch {
    // 저장소를 못 쓰면 그대로 둔다.
  }
}

/** 조건이 맞을 때까지 기다린다. 너무 오래 걸리면 장면을 멈춘다. */
async function until(check) {
  const started = Date.now()
  for (;;) {
    const value = check()
    if (value) return value
    if (Date.now() - started > STEP_TIMEOUT_MS) throw new Error('기다리던 화면이 나오지 않았어요')
    await sleep(60)
  }
}

/** n번째 요소. 음수면 뒤에서부터 (-1 = 마지막) */
function nth(sel, n = 0) {
  const all = document.querySelectorAll(sel)
  return all[n < 0 ? all.length + n : n] ?? null
}

const enabled = (el) => (el && !el.disabled ? el : null)

function forwardable(target, key) {
  if (key === 'PageDown' || key === 'PageUp') return true
  if (target.closest?.('.bb-map')) return false
  if (target.isContentEditable) return false
  if (target.tagName === 'TEXTAREA') return target.value === ''
  if (target.tagName === 'INPUT') return target.value === ''
  return true
}
