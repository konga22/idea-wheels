// [팀 기능] 마인드맵 화면: SVG 뷰포트 + 위쪽 막대(보관함 · 제목 · 저장 · 내려받기) + 확대 버튼 + 아래쪽 막대(mapControls)
// 채팅 화면일 때도 마인드맵은 유리 패널 뒤에 흐릿하게 비친다. 막대와 버튼은 마인드맵 화면에서만 보인다.
import { h, s, icon, setStyle } from '../../core/dom.js'
import { visibleIds, ROOT_POS } from './model.js'
import { boundsOf } from './layout.js'
import { drawMap, measure, clearMeasureCache } from './render.js'
import { viewTransform, fitView } from './viewport.js'
import { attachGestures } from './gestures.js'
import { createMapActions } from './actions.js'
import { createMapControls } from './mapControls.js'
import { exportPng } from './export.js'
import { encodeShare } from '../share.js'

// 마인드맵을 화면에 맞출 때 비워 둘 자리: 위 막대 두 줄, 아래 막대, 양옆
const INSETS = { top: 124, bottom: 92, side: 12 }

/**
 * @param {ReturnType<typeof import('../../core/store.js').createStore>} store
 *   읽는 값: map, mapTitle, mapKind, view ('chat' | 'map'), mapSel, mapBusy, mapLinkFrom (actions.js 참고),
 *           savedId, presenter, readOnly(공유 링크로 연 보기 전용)
 * @param {{
 *   gate: ReturnType<typeof import('../../core/aiGate.js').createAiGate>,
 *   notify: (message: string) => void,
 *   onMenu: () => void, onSave: () => void, onClose: () => void,
 *   onAdopt: () => void, onLeaveShared: () => void,  보기 전용일 때: 내 보관함에 담기 · 새로 시작
 *   wildMash?: (path: string[]) => string | null,  발표 페이지용 (actions.js)
 * }} deps
 */
export function createMapView(store, { gate, notify, onMenu, onSave, onClose, onAdopt, onLeaveShared, wildMash }) {
  const world = s('g', { class: 'bb-map__world' })
  const svg = s('svg', { class: 'bb-map__svg', role: 'group', 'aria-label': '마인드맵 가지' }, world)
  const viewport = h('div', {
    class: 'bb-map__viewport',
    tabindex: '-1',
    'aria-label': '마인드맵. 끌어서 옮기고, 휠이나 두 손가락으로 확대해요. 가지를 누르면 넓힐 수 있어요. 화살표 키로 옮기고, 더하기·빼기 키로 확대·축소, 0으로 화면에 맞추고, Esc로 닫아요.',
  }, svg)

  const titleText = h('span', { class: 'bb-map-title__text' })
  const titleDot = h('span', { class: 'bb-map-title__dot', 'aria-hidden': 'true' })
  const zoomText = h('span', { class: 'bb-zoom__pct', 'aria-live': 'polite' }, '100%')

  const glassBtn = (label, iconName, onClick) =>
    h('button', { type: 'button', class: 'bb-glass-btn bb-glass-btn--strong', 'aria-label': label, onClick }, icon(iconName))
  const zoomBtn = (label, iconName, onClick) =>
    h('button', { type: 'button', class: 'bb-zoom__btn', 'aria-label': label, onClick }, icon(iconName, { size: 18, stroke: 2 }))

  let view = { x: 0, y: 0, z: 1 }
  const size = () => ({ w: viewport.clientWidth || window.innerWidth, h: viewport.clientHeight || window.innerHeight })

  function setView(next, animate) {
    view = next
    setStyle(world, { transition: animate ? 'transform 320ms var(--ease-out)' : 'none', transform: viewTransform(view, size()) })
    zoomText.textContent = `${Math.round(view.z * 100)}%`
  }

  function fit(animate) {
    const map = store.get().map
    if (!map) return
    const bounds = boundsOf(map, visibleIds(map), measure)
    if (bounds) setView(fitView(bounds, size(), INSETS), animate)
  }

  /** 새로 생긴 가지가 화면 밖이면, 지금 배율을 넘지 않게 그 가지들이 다 보이도록 옮긴다. */
  function focusOn(ids) {
    const map = store.get().map
    const bounds = map && boundsOf(map, ids.filter((id) => map.nodes[id]), measure)
    if (!bounds) return
    const { w, h: height } = size()
    const toScreen = (x, y) => ({
      x: w / 2 + view.x + (x - ROOT_POS.x) * view.z,
      y: height / 2 + view.y + (y - ROOT_POS.y) * view.z,
    })
    const a = toScreen(bounds.x0, bounds.y0)
    const b = toScreen(bounds.x1, bounds.y1)
    const inside = a.x >= INSETS.side && b.x <= w - INSETS.side && a.y >= INSETS.top && b.y <= height - INSETS.bottom
    if (!inside) setView(fitView(bounds, size(), INSETS, view.z), true)
  }

  const actions = createMapActions(store, { gate, notify, focusOn, onClose, wildMash })
  const controls = createMapControls(store, actions, { onReopen: onClose, onAdopt, onLeaveShared })

  // ── 내보내기: PNG · 보기 전용 링크 ──
  async function savePng() {
    closeExport()
    const { map, mapTitle, presenter } = store.get()
    if (!map) return
    try {
      await exportPng(map, { title: mapTitle, presenter })
      notify('마인드맵을 이미지로 내려받았어요')
    } catch {
      notify('이미지를 만들지 못했어요')
    }
  }

  async function copyLink() {
    closeExport()
    const state = store.get()
    const result = state.msgs.findLast((m) => m.type === 'result')
    if (!state.map) return
    const { hash, tooLong } = await encodeShare({
      kind: state.mapKind ?? 'combo',
      title: state.mapTitle,
      summary: result?.idea.summary ?? '',
      map: state.map,
    })
    if (tooLong) return notify('마인드맵이 커서 링크로 담기 어려워요. 이미지로 내려받아 주세요.')
    const url = `${window.location.origin}${window.location.pathname}${hash}`
    try {
      await navigator.clipboard.writeText(url)
      notify('보기 전용 링크를 복사했어요')
    } catch {
      window.prompt('이 링크를 복사해 주세요', url)
    }
  }

  const saveBtn = glassBtn('보관함에 저장', 'bookmark', () => onSave())
  const exportBtn = glassBtn('내보내기', 'download', () => toggleExport())
  exportBtn.setAttribute('aria-haspopup', 'menu')
  const exportMenu = h('div', { class: 'bb-menu bb-export-menu', role: 'menu', 'aria-label': '내보내기', hidden: true },
    h('button', { type: 'button', role: 'menuitem', class: 'bb-menu__item', onClick: savePng }, icon('image', { size: 18, stroke: 1.9 }), '이미지로 내려받기'),
    h('button', { type: 'button', role: 'menuitem', class: 'bb-menu__item', onClick: copyLink }, icon('share', { size: 18, stroke: 1.9 }), '보기 전용 링크 복사'),
  )
  function toggleExport() {
    exportMenu.hidden = !exportMenu.hidden
    exportBtn.setAttribute('aria-expanded', String(!exportMenu.hidden))
    if (!exportMenu.hidden) requestAnimationFrame(() => exportMenu.querySelector('button')?.focus())
  }
  function closeExport() {
    if (exportMenu.hidden) return
    exportMenu.hidden = true
    exportBtn.setAttribute('aria-expanded', 'false')
  }
  exportMenu.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    e.stopPropagation()
    closeExport()
    exportBtn.focus()
  })
  document.addEventListener('pointerdown', (e) => {
    if (!exportMenu.hidden && !exportMenu.contains(e.target) && !exportBtn.contains(e.target)) closeExport()
  })

  const el = h('div', { class: 'bb-map' },
    viewport,
    h('div', { class: 'bb-mapbar' },
      glassBtn('아이디어 보관함 열기', 'menu', onMenu),
      h('div', { class: 'bb-map-title' }, titleDot, titleText),
      saveBtn,
      exportBtn,
    ),
    exportMenu,
    h('div', { class: 'bb-zoom', role: 'group', 'aria-label': '마인드맵 확대·축소' },
      zoomBtn('축소', 'minus', () => gestures.zoomBy(1 / 1.25)),
      zoomText,
      zoomBtn('확대', 'plus', () => gestures.zoomBy(1.25)),
      h('span', { class: 'bb-zoom__sep', 'aria-hidden': 'true' }),
      zoomBtn('화면에 맞추기', 'fit', () => fit(true)),
    ),
    controls.el,
  )

  const gestures = attachGestures(viewport, {
    getView: () => view,
    setView,
    size,
    fit: () => fit(true),
    onEscape: () => actions.escape(),
    onTap: (id) => actions.tap(id),
  })

  // ── 그리기 ──
  let drawn = { map: null, sel: null, busy: null, linkFrom: null, presenter: false }
  let drawnIds = new Set()

  function redraw(state, animateAll) {
    const map = state.map
    const focusedNode = document.activeElement?.closest?.('[data-node]')?.dataset.node
    const ids = map ? visibleIds(map) : []
    const fresh = animateAll ? null : new Set(ids.filter((id) => !drawnIds.has(id)))
    const marks = { selected: state.mapSel, busy: state.mapBusy, linkFrom: state.mapLinkFrom, fresh, presenter: Boolean(state.presenter) }
    world.replaceChildren(...(map ? [drawMap(map, marks)] : []))
    drawnIds = new Set(ids)
    drawn = { map, sel: state.mapSel, busy: state.mapBusy, linkFrom: state.mapLinkFrom, presenter: Boolean(state.presenter) }
    // 다시 그려도 키보드 포커스가 같은 가지에 남게 한다.
    if (focusedNode) world.querySelector(`[data-node="${focusedNode}"]`)?.focus({ preventScroll: true })
  }

  function render(state, prev) {
    const isNewIdea = state.map?.id !== drawn.map?.id
    const changed = state.map !== drawn.map || state.mapSel !== drawn.sel || state.mapBusy !== drawn.busy
      || state.mapLinkFrom !== drawn.linkFrom || Boolean(state.presenter) !== drawn.presenter
    if (changed) {
      if (isNewIdea) drawnIds = new Set()
      redraw(state, isNewIdea)
      if (state.map && isNewIdea) fit(false)
    }
    titleText.textContent = state.mapTitle ?? ''
    el.classList.toggle('bb-map--random', state.mapKind === 'random')
    el.classList.toggle('has-map', Boolean(state.map))
    el.classList.toggle('is-linking', Boolean(state.mapLinkFrom))
    el.classList.toggle('is-readonly', Boolean(state.readOnly))
    saveBtn.hidden = Boolean(state.readOnly)
    saveBtn.classList.toggle('is-saved', Boolean(state.savedId))
    saveBtn.setAttribute('aria-pressed', String(Boolean(state.savedId)))
    saveBtn.setAttribute('aria-label', state.savedId ? '보관함에서 빼기' : '보관함에 저장')

    const open = state.view === 'map' && Boolean(state.map)
    const wasOpen = prev ? prev.view === 'map' && Boolean(prev.map) : false
    el.classList.toggle('is-open', open)
    viewport.tabIndex = open ? 0 : -1
    if (open && !wasOpen) viewport.focus({ preventScroll: true })
  }

  render(store.get())
  store.subscribe(render)
  window.addEventListener('resize', () => setView(view, false))
  // 웹폰트가 늦게 오면 글자 폭이 바뀌므로 다시 재서 다시 그린다.
  document.fonts?.ready.then(() => {
    clearMeasureCache()
    redraw(store.get(), false)
    fit(false)
  })

  return { el, fit }
}
