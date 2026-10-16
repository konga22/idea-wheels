// [팀 기능] 마인드맵 보는 위치(이동 · 확대) 계산. 순수 함수.
//
// view = { x, y, z }. 마인드맵 좌표 p는 화면에서 이렇게 보인다:
//   화면 x = W/2 + v.x + (p.x - 195) · z
//   화면 y = H/2 + v.y + (p.y - 420) · z
// 즉 view가 { 0, 0, 1 }이면 루트가 화면 한가운데에 원래 크기로 보인다.
import { ROOT_POS } from './model.js'

export const ZOOM_MIN = 0.5
export const ZOOM_MAX = 2.5

export const clampZoom = (z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z))

/** CSS transform 문자열 (transform-origin 0 0 기준) */
export function viewTransform(view, size) {
  const tx = size.w / 2 + view.x - ROOT_POS.x * view.z
  const ty = size.h / 2 + view.y - ROOT_POS.y * view.z
  return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${view.z.toFixed(3)})`
}

/**
 * 사각형(bounds)이 화면의 빈 곳(insets를 뺀 영역)에 다 보이도록 맞춘다.
 * @param {{ x0: number, x1: number, y0: number, y1: number }} bounds
 * @param {{ w: number, h: number }} size 화면 크기
 * @param {{ top: number, bottom: number, side: number }} insets 위 막대, 아래 막대, 양옆 여백
 */
export function fitView(bounds, size, insets, zMax = 1) {
  const areaW = Math.max(1, size.w - insets.side * 2)
  const areaH = Math.max(1, size.h - insets.top - insets.bottom)
  const z = clampZoom(Math.min(zMax, areaW / Math.max(1, bounds.x1 - bounds.x0), areaH / Math.max(1, bounds.y1 - bounds.y0)))
  const cx = (bounds.x0 + bounds.x1) / 2
  const cy = (bounds.y0 + bounds.y1) / 2
  const areaCenterY = insets.top + areaH / 2
  return {
    x: -(cx - ROOT_POS.x) * z,
    y: areaCenterY - size.h / 2 - (cy - ROOT_POS.y) * z,
    z,
  }
}

/**
 * 화면의 한 점(p)을 고정한 채 확대 배율을 바꾼다. (휠 · 두 손가락 · +/- 버튼)
 * @param {{ x: number, y: number }} p 화면 좌표 (뷰포트 왼쪽 위 기준)
 */
export function zoomAt(view, p, z, size) {
  const nz = clampZoom(z)
  const k = nz / view.z
  const ox = p.x - size.w / 2
  const oy = p.y - size.h / 2
  return { x: ox - (ox - view.x) * k, y: oy - (oy - view.y) * k, z: nz }
}

/** 두 손가락: 시작 때 두 점(a0, b0)과 지금 두 점(a, b)으로 새 view를 만든다. */
export function pinchView(start, a0, b0, a, b, size) {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  const zoomed = zoomAt(start, m0, start.z * (d / d0), size)
  return { ...zoomed, x: zoomed.x + (m.x - m0.x), y: zoomed.y + (m.y - m0.y) }
}
