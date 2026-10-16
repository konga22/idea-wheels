// [팀 기능] 마인드맵 끌기 · 두 손가락 확대 · 휠 · 키보드. (기술 스펙 8.2)
// 바꾸는 건 view 하나뿐이다. 그리기는 mapView가 한다.
import { zoomAt, pinchView } from './viewport.js'

const DRAG_START_PX = 5
const KEY_STEP_PX = 40

/**
 * @param {HTMLElement} el 마인드맵 뷰포트
 * @param {{
 *   getView: () => { x: number, y: number, z: number },
 *   setView: (view: { x: number, y: number, z: number }, animate: boolean) => void,
 *   size: () => { w: number, h: number },
 *   fit: () => void,
 *   onEscape: () => void,
 *   onTap: (nodeId: string | null) => void,  끌지 않고 누른 노드 (빈 곳이면 null)
 * }} handlers
 */
export function attachGestures(el, { getView, setView, size, fit, onEscape, onTap }) {
  /** @type {Map<number, { x: number, y: number }>} */
  const pointers = new Map()
  let start = null
  let dragging = false
  let moved = false // 이번 누름에서 끌었는지 (끌었으면 누름으로 치지 않는다)
  let downNode = null

  const local = (e) => {
    const r = el.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  // 손가락 수가 바뀔 때마다 기준점을 다시 잡는다. (두 손가락 → 한 손가락으로 바뀌어도 튀지 않게)
  const snapshot = () => {
    start = { view: getView(), points: new Map([...pointers].map(([id, p]) => [id, { ...p }])) }
  }

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (pointers.size === 0) {
      moved = false
      downNode = e.target.closest?.('[data-node]')?.dataset.node ?? null
    }
    pointers.set(e.pointerId, local(e))
    if (pointers.size > 1) {
      dragging = true
      moved = true
    }
    snapshot()
  })

  el.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !start) return
    pointers.set(e.pointerId, local(e))

    if (pointers.size >= 2) {
      const [a, b] = [...pointers.keys()]
      const a0 = start.points.get(a)
      const b0 = start.points.get(b)
      if (a0 && b0) setView(pinchView(start.view, a0, b0, pointers.get(a), pointers.get(b), size()), false)
      return
    }

    const p = pointers.get(e.pointerId)
    const p0 = start.points.get(e.pointerId)
    if (!p0) return
    const dx = p.x - p0.x
    const dy = p.y - p0.y
    if (!dragging && Math.hypot(dx, dy) > DRAG_START_PX) {
      dragging = true
      moved = true
      el.setPointerCapture?.(e.pointerId)
      el.classList.add('is-dragging')
    }
    if (dragging) setView({ ...start.view, x: start.view.x + dx, y: start.view.y + dy }, false)
  })

  const release = (e) => {
    if (!pointers.delete(e.pointerId)) return
    if (pointers.size === 0) {
      dragging = false
      el.classList.remove('is-dragging')
      if (!moved && e.type === 'pointerup') onTap(downNode)
    }
    snapshot()
  }
  el.addEventListener('pointerup', release)
  el.addEventListener('pointercancel', release)

  // 휠: 마우스 휠과 트랙패드 집기(ctrlKey) 둘 다 확대·축소
  el.addEventListener('wheel', (e) => {
    e.preventDefault()
    const view = getView()
    setView(zoomAt(view, local(e), view.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), size()), false)
  }, { passive: false })

  el.addEventListener('keydown', (e) => {
    // 가지에 포커스가 있을 때: Enter · Space로 고른다
    const nodeId = e.target.closest?.('[data-node]')?.dataset.node
    if (nodeId && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      onTap(nodeId)
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      onEscape()
      return
    }
    if (e.target !== el && !nodeId) return
    const view = getView()
    const move = { ArrowLeft: [KEY_STEP_PX, 0], ArrowRight: [-KEY_STEP_PX, 0], ArrowUp: [0, KEY_STEP_PX], ArrowDown: [0, -KEY_STEP_PX] }[e.key]
    if (move) setView({ ...view, x: view.x + move[0], y: view.y + move[1] }, true)
    else if (e.key === '+' || e.key === '=') zoomBy(1.25)
    else if (e.key === '-' || e.key === '_') zoomBy(1 / 1.25)
    else if (e.key === '0') fit()
    else return
    e.preventDefault()
  })

  /** 화면 가운데를 기준으로 확대·축소 (+/- 버튼, 키보드) */
  function zoomBy(factor) {
    const view = getView()
    const sz = size()
    setView(zoomAt(view, { x: sz.w / 2, y: sz.h / 2 }, view.z * factor, sz), true)
  }

  return { zoomBy }
}
