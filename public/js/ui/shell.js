// 화면 틀: 유리 뒤에 비치는 빈 마인드맵, 유리 패널 위쪽 버튼 줄
import { h, s, icon } from '../core/dom.js'

// 390×844 화면 기준 좌표. 프로토타입과 같다.
const GHOST_ROOT = { x: 195, y: 420 }
const GHOST_SLOTS = [
  { x: 195, y: 259, tone: 'orange' },
  { x: 86, y: 551, tone: 'blue' },
  { x: 304, y: 551, tone: 'orange' },
]
const GHOST_EDGES = 'M195 420 C195 360 195 320 195 259 M195 420 C150 470 90 480 86 551 M195 420 C240 470 300 480 304 551'

const at = ({ x, y }) => ({ left: `${x}px`, top: `${y}px` })

/** 아직 마인드맵이 없을 때 유리 뒤에 흐릿하게 비치는 빈 마인드맵 */
export function ghostMap() {
  return h('div', { class: 'bb-map-layer', 'aria-hidden': 'true' },
    h('div', { class: 'bb-ghost' },
      s('svg', { class: 'bb-ghost__edges', width: 390, height: 844, viewBox: '0 0 390 844' },
        s('path', { d: GHOST_EDGES, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-dasharray': '4 6' }),
      ),
      h('div', { class: 'bb-ghost__node bb-ghost__root', style: at(GHOST_ROOT) }, '새 아이디어'),
      GHOST_SLOTS.map((slot) =>
        h('div', { class: ['bb-ghost__node', 'bb-ghost__slot', `bb-ghost__slot--${slot.tone}`], style: at(slot) }),
      ),
    ),
  )
}

/**
 * 유리 패널 위쪽 버튼 줄: 보관함 · 마인드맵 보기 · 새 아이디어
 * 가운데 ˅ 버튼은 마인드맵이 생기면 켜지고, 아직 안 열어 본 새 마인드맵이면 반짝이며 안내 말풍선을 띄운다.
 * @param {ReturnType<typeof import('../core/store.js').createStore>} store  읽는 값: map, mapFresh
 * @param {{ onMenu: () => void, onNew: () => void, onShowMap: () => void }} handlers
 */
export function createTopBar(store, { onMenu, onNew, onShowMap }) {
  const chevron = h('button', {
    type: 'button',
    class: 'bb-glass-btn bb-chevron',
    'aria-label': '채팅 내리고 마인드맵 보기',
    disabled: true,
    onClick: onShowMap,
  }, icon('chevronDown', { stroke: 2.2 }))
  const ready = h('span', { class: 'bb-ready', hidden: true }, '마인드맵이 준비됐어요')

  const el = h('div', { class: 'bb-column bb-topbar' },
    h('button', { type: 'button', class: 'bb-glass-btn', 'aria-label': '아이디어 보관함 열기', onClick: onMenu }, icon('menu')),
    h('div', { class: 'bb-topbar__center' }, chevron, ready),
    h('button', { type: 'button', class: 'bb-glass-btn', 'aria-label': '새 아이디어', onClick: onNew }, icon('newIdea')),
  )

  function render(state) {
    chevron.disabled = !state.map
    chevron.classList.toggle('is-ready', Boolean(state.map))
    chevron.classList.toggle('bb-ring', Boolean(state.map && state.mapFresh))
    ready.hidden = !(state.map && state.mapFresh)
  }
  render(store.get())
  store.subscribe(render)
  return { el, focus: () => chevron.focus() }
}
