// 채팅 메시지 목록. 메시지 type마다 그리는 함수(renderer)를 받아서 그린다.
// ui/는 main/·team/을 모른다. 각 흐름이 자기 메시지 renderer를 app.js에서 넘겨준다.
//
// 다시 그리기 규칙: 메시지 객체가 바뀐 것만 새로 그린다. 새 메시지는 아래에 붙이고 끝까지 내린다.
// 새로 그릴 때 그 안에 포커스가 있었으면, 같은 data-focus-key를 가진 요소로 포커스를 옮긴다.
import { h } from '../core/dom.js'

/** @typedef {(msg: any, state: any) => Node} Renderer */

/** @type {Record<string, Renderer>} */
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
    if (appended) requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }))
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
