// 채팅 메시지 목록. 메시지 type마다 그리는 함수(renderer)를 받아서 그린다.
// ui/는 main/·team/을 모른다. 각 흐름이 자기 메시지 renderer를 app.js에서 넘겨준다.
//
// 다시 그리기 규칙: 메시지 객체가 바뀐 것만 새로 그린다. 새 메시지는 아래에 붙이고 끝까지 내린다.
// 새로 그릴 때 그 안에 포커스가 있었으면, 같은 data-focus-key를 가진 요소로 포커스를 옮긴다.
//
// 맨 아래 따라가기: 내린 뒤에도 메시지가 늦게 커질 수 있다 (웹폰트가 늦게 와서 줄이 바뀜, 찾은 조각이 나타남,
// 카드가 제자리에서 바뀜). 그래서 목록 크기가 바뀔 때마다, 맨 아래를 보고 있었으면 다시 맨 아래로 맞춘다.
// 사람이 위로 올려 읽는 중이면 끌어내리지 않는다. 새 메시지가 붙으면 다시 따라간다.
import { h } from '../core/dom.js'

/** @typedef {(msg: any, state: any) => Node} Renderer */

/** @type {Record<string, Renderer>} */
const NEAR_BOTTOM_PX = 48

const BASE_RENDERERS = {
  user: (msg) => h('div', { class: 'bb-bubble' }, msg.text),
  ai: (msg) => h('p', { class: 'bb-ai-text' }, msg.text),
}

/**
 * @param {ReturnType<typeof import('../core/store.js').createStore>} store
 * @param {Record<string, Renderer>} renderers type → 그리는 함수
 * @param {string[]} [deps] 이 값이 바뀌면 메시지를 모두 다시 그린다 (renderer가 state에서 읽는 값)
 */
export function createChat(store, renderers, deps = ['busy']) {
  const all = { ...BASE_RENDERERS, ...renderers }
  const list = h('div', { class: 'bb-column bb-msgs', role: 'log', 'aria-live': 'polite' })
  const el = h('div', { class: 'bb-scroll' }, list)
  /** @type {Map<string, { msg: any, key: string, el: Element }>} */
  const shown = new Map()
  const depKey = (state) => deps.map((d) => String(state[d])).join('|')

  let follow = true // 맨 아래를 따라가는지
  let touched = false // 마지막으로 내린 뒤 사람이 직접 스크롤했는지 (프로그램이 내리는 중의 scroll 이벤트와 구분)
  const nearBottom = () => el.scrollHeight - el.clientHeight - el.scrollTop < NEAR_BOTTOM_PX
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    el.addEventListener(type, () => { touched = true }, { passive: true })
  }
  el.addEventListener('scroll', () => {
    if (touched) follow = nearBottom()
  }, { passive: true })
  let smoothUntil = 0 // 새 메시지가 붙은 직후에는 부드럽게, 그 밖에 늦게 커진 것은 바로 맞춘다
  function toBottom() {
    if (!follow) return
    if (performance.now() < smoothUntil) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    else el.scrollTop = el.scrollHeight
  }
  // 목록이 커지거나 칸 높이가 바뀌면 (키보드 · 창 크기) 맨 아래에 다시 맞춘다.
  const resized = new ResizeObserver(toBottom)
  resized.observe(list)
  resized.observe(el)

  function view(msg, state) {
    const render = all[msg.type]
    const body = render ? render(msg, state) : h('p', { class: 'bb-ai-text' }, '')
    return h('div', { class: ['bb-msg', msg.type === 'user' ? 'bb-msg--user' : 'bb-msg--ai'], 'data-msg': msg.id }, body)
  }

  function render(state, prev) {
    const key = depKey(state)
    if (prev && state.msgs === prev.msgs && key === depKey(prev)) return
    const ids = new Set()
    let appended = false

    for (const msg of state.msgs) {
      ids.add(msg.id)
      const old = shown.get(msg.id)
      if (old && old.msg === msg && old.key === key) continue
      const next = view(msg, state)
      if (old) {
        replaceKeepingFocus(old.el, next)
      } else {
        next.classList.add('bb-in')
        list.append(next)
        appended = true
      }
      shown.set(msg.id, { msg, key, el: next })
    }
    for (const [id, old] of shown) {
      if (ids.has(id)) continue
      old.el.remove()
      shown.delete(id)
    }
    if (appended) {
      follow = true
      touched = false
      smoothUntil = performance.now() + 600
      requestAnimationFrame(toBottom)
    }
  }

  render(store.get())
  store.subscribe(render)
  return { el }
}

function replaceKeepingFocus(oldEl, newEl) {
  const active = document.activeElement
  const key = oldEl.contains(active) ? active.dataset.focusKey : null
  oldEl.replaceWith(newEl)
  if (key) newEl.querySelector(`[data-focus-key="${key}"]`)?.focus()
}
