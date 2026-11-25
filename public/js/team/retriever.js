// [팀 기능] 리트리버 로딩: 두벌식 자판 위에 발도장이 찍힌다. (기술 스펙 8.3)
// AI를 기다리는 동안에는 난타 글자를, 답이 오면 AI가 찾은 조각 글자를 밟는다.
import { h, s, setStyle } from '../core/dom.js'
import { KEY_ROWS, stripNoise } from '../../shared/mash.js'

// 자판 크기 316×98 기준 좌표. 화면에는 퍼센트로 놓아서 카드가 좁으면 자판도 같이 줄어든다.
const BOARD_W = 316
const BOARD_H = 98
const KEY_W = 28
const KEY_H = 30
const ROW_OFFSET = [0, 16, 48]
const STEP_S = 0.32
const MAX_PAWS = 12

/** 자모 → 자판 위치 */
const KEY_POS = new Map()
KEY_ROWS.forEach((row, r) => {
  ;[...row].forEach((ch, c) => KEY_POS.set(ch, { x: ROW_OFFSET[r] + c * 32, y: r * 34 }))
})

/** 발바닥 모양 아이콘 */
export function pawIcon(size = 18) {
  return s('svg', { class: 'bb-paw-icon', width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    s('ellipse', { cx: 12, cy: 16.5, rx: 5, ry: 4.2 }),
    s('ellipse', { cx: 5, cy: 10, rx: 2.1, ry: 2.7 }),
    s('ellipse', { cx: 9.4, cy: 5.8, rx: 2.1, ry: 2.8 }),
    s('ellipse', { cx: 14.6, cy: 5.8, rx: 2.1, ry: 2.8 }),
    s('ellipse', { cx: 19, cy: 10, rx: 2.1, ry: 2.7 }),
  )
}

/**
 * 자판과 발도장. text의 자모를 차례로 밟는다. (기호는 건너뛴다)
 * @param {string} text 난타, 또는 찾은 조각 자모를 이은 것
 */
export function keyboard(text) {
  const steps = [...stripNoise(text)].map((ch) => KEY_POS.get(ch)).filter(Boolean).slice(0, MAX_PAWS)
  const duration = Math.max(2.4, steps.length * STEP_S)

  const keys = [...KEY_POS].map(([ch, pos]) =>
    h('div', { class: 'bb-key', style: place(pos) }, ch))
  const paws = steps.map((pos, i) =>
    h('div', {
      class: 'bb-paw',
      style: { ...place(pos), 'animation-delay': `${(i * STEP_S).toFixed(2)}s`, 'animation-duration': `${duration.toFixed(2)}s` },
    }, pawIcon()))

  return h('div', { class: 'bb-stage', 'aria-hidden': 'true' }, h('div', { class: 'bb-keys' }, keys, paws))
}

const pct = (value, total) => `${((value / total) * 100).toFixed(3)}%`

function place({ x, y }) {
  return { left: pct(x, BOARD_W), top: pct(y, BOARD_H), width: pct(KEY_W, BOARD_W), height: pct(KEY_H, BOARD_H) }
}

/** 찾은 조각 칩. stagger가 있으면 하나씩 차례로 나타난다. */
export function foundChip(fragment, index = 0, stagger = false) {
  const chip = h('span', { class: ['bb-found', stagger && 'bb-in'] }, pawIcon(13), fragment.label)
  if (stagger) setStyle(chip, { 'animation-delay': `${index * 0.35}s` })
  return chip
}
