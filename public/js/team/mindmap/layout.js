// [팀 기능] 마인드맵 노드 크기와 글 줄바꿈. 글자 폭을 재는 함수(measure)를 받아서 순수하게 계산한다.
// 브라우저에서는 canvas.measureText를, 테스트에서는 가짜 measure를 넣는다.
import { depthOf, isVisible } from './model.js'

/** @typedef {(text: string, font: string) => number} Measure */

export const FONTS = {
  rootSmall: '400 11.5px "IBM Plex Sans KR"',
  root: '600 15.5px "IBM Plex Sans KR"',
  big: '600 15px "IBM Plex Sans KR"',
  small: '500 13px "IBM Plex Sans KR"',
  bridgeSub: '600 11px "IBM Plex Sans KR"',
  bridge: '600 13.5px "IBM Plex Sans KR"',
}

const ROOT = { maxW: 200, padX: 20, padTop: 12, padBottom: 14, smallLine: 15, line: 21.7 }
const BIG = { w: 132, padX: 10, padTop: 9, tile: 30, gap: 4, line: 19.5, padBottom: 10 }
const SMALL = { h: 34, padX: 13, maxW: 240, icon: 20 }
const BRIDGE = { maxW: 180, padX: 12, padTop: 8, sub: 14, gap: 2, line: 18, padBottom: 9, icon: 17 }

/**
 * 띄어쓰기 단위로 줄을 나눈다. 한 단어가 한 줄보다 길면 글자 단위로 자른다.
 * maxLines를 넘으면 마지막 줄 끝을 … 로 줄인다.
 * @param {Measure} measure
 */
export function wrapText(text, maxWidth, font, measure, maxLines = 2) {
  const fits = (s) => measure(s, font) <= maxWidth
  const lines = []
  let line = ''
  for (const word of String(text).trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (fits(next)) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''
    // 단어 하나가 너무 길면 글자 단위로 나눈다
    let rest = word
    while (rest && !fits(rest)) {
      let cut = rest.length - 1
      while (cut > 1 && !fits(rest.slice(0, cut))) cut -= 1
      lines.push(rest.slice(0, cut))
      rest = rest.slice(cut)
    }
    line = rest
  }
  if (line) lines.push(line)

  if (lines.length <= maxLines) return lines
  const kept = lines.slice(0, maxLines)
  let last = kept[maxLines - 1]
  while (last.length > 1 && !fits(`${last}…`)) last = last.slice(0, -1)
  kept[maxLines - 1] = `${last.trimEnd()}…`
  return kept
}

/**
 * 노드 상자 크기와 줄. 좌표 (x, y)는 상자의 가운데다.
 * @returns {{ shape: 'root' | 'big' | 'small' | 'bridge', w: number, h: number, lines: string[] }}
 */
export function nodeBox(map, id, measure) {
  return boxFor(map.nodes[id], depthOf(map, id), measure)
}

/**
 * 아직 마인드맵에 없는 노드도 크기를 잴 수 있게 노드와 깊이만 받는다.
 * @param {{ kind: string, label: string, sub?: string }} node
 */
export function boxFor(node, depth, measure) {
  if (node.kind === 'root') {
    const lines = wrapText(node.label, ROOT.maxW - ROOT.padX * 2, FONTS.root, measure, 3)
    const textW = Math.max(measure('아이디어', FONTS.rootSmall), ...lines.map((l) => measure(l, FONTS.root)))
    return {
      shape: 'root',
      w: Math.min(ROOT.maxW, Math.ceil(textW) + ROOT.padX * 2),
      h: ROOT.padTop + ROOT.smallLine + 2 + lines.length * ROOT.line + ROOT.padBottom,
      lines,
    }
  }
  if (node.kind === 'bridge') {
    const maxText = BRIDGE.maxW - BRIDGE.padX * 2
    const lines = wrapText(node.label, maxText, FONTS.bridge, measure, 2)
    const sub = node.sub ?? ''
    const textW = Math.max(measure(sub, FONTS.bridgeSub) + BRIDGE.icon, ...lines.map((l) => measure(l, FONTS.bridge)))
    return {
      shape: 'bridge',
      w: Math.min(BRIDGE.maxW, Math.ceil(textW) + BRIDGE.padX * 2),
      h: BRIDGE.padTop + BRIDGE.sub + BRIDGE.gap + lines.length * BRIDGE.line + BRIDGE.padBottom,
      lines,
    }
  }
  if (depth === 1) {
    const lines = wrapText(node.label, BIG.w - BIG.padX * 2, FONTS.big, measure, 2)
    return { shape: 'big', w: BIG.w, h: BIG.padTop + BIG.tile + BIG.gap + lines.length * BIG.line + BIG.padBottom, lines }
  }
  const icon = node.kind === 'frag' || node.kind === 'mine' ? SMALL.icon : 0
  const maxText = SMALL.maxW - SMALL.padX * 2 - icon
  const [line] = wrapText(node.label, maxText, FONTS.small, measure, 1)
  return { shape: 'small', w: Math.ceil(measure(line, FONTS.small)) + SMALL.padX * 2 + icon, h: SMALL.h, lines: [line] }
}

/** 노드들을 모두 감싸는 사각형 */
export function boundsOf(map, ids, measure) {
  let x0 = Infinity
  let x1 = -Infinity
  let y0 = Infinity
  let y1 = -Infinity
  for (const id of ids) {
    const node = map.nodes[id]
    if (!node) continue
    const { w, h } = nodeBox(map, id, measure)
    x0 = Math.min(x0, node.x - w / 2)
    x1 = Math.max(x1, node.x + w / 2)
    y0 = Math.min(y0, node.y - h / 2)
    y1 = Math.max(y1, node.y + h / 2)
  }
  return x0 === Infinity ? null : { x0, x1, y0, y1 }
}

/** 부모 → 자식을 잇는 살짝 휜 곡선 (프로토타입 bbCurve) */
export function curve(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const qx = (a.x + b.x) / 2 - dy * 0.12
  const qy = (a.y + b.y) / 2 + dx * 0.12
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
}

// ── 새 가지 자리 찾기 (기술 스펙 8.2: 이미 있는 가지는 움직이지 않는다) ──────────

const GAP = 10

/** 보이는 노드 상자들 (겹침 검사용) */
function placedBoxes(map, measure) {
  return Object.keys(map.nodes)
    .filter((id) => isVisible(map, id))
    .map((id) => ({ x: map.nodes[id].x, y: map.nodes[id].y, ...nodeBox(map, id, measure) }))
}

const overlaps = (boxes, x, y, w, h) =>
  boxes.some((b) => Math.abs(b.x - x) < (b.w + w) / 2 + GAP && Math.abs(b.y - y) < (b.h + h) / 2 + GAP)

/**
 * 부모 둘레에서 새 가지 자리를 찾는다. 할아버지 → 부모 방향(바깥쪽)부터 양옆으로 번갈아 보고,
 * 빈 곳이 없으면 원을 넓힌다. (프로토타입 placeNew)
 * @param {{ kind: string, label: string }[]} probes 붙일 가지들
 * @returns {{ x: number, y: number }[]}
 */
export function placeNew(map, parentId, probes, measure) {
  const parent = map.nodes[parentId]
  const grand = parent.parentId && parent.kind !== 'bridge' ? map.nodes[parent.parentId] : null
  const base = grand ? Math.atan2(parent.y - grand.y, parent.x - grand.x) : -Math.PI / 2
  const depth = parent.kind === 'root' ? 1 : depthOf(map, parentId) + 1
  const dist = depth === 1 ? 215 : 125
  const boxes = placedBoxes(map, measure)

  return probes.map((probe) => {
    const { w, h } = boxFor(probe, depth, measure)
    let spot = null
    for (let ring = 0; ring < 8 && !spot; ring++) {
      const r = dist + ring * 55
      for (let k = 0; k < 17 && !spot; k++) {
        const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.36
        const x = parent.x + Math.cos(a) * r
        const y = parent.y + Math.sin(a) * r * 1.1
        if (!overlaps(boxes, x, y, w, h)) spot = { x, y }
      }
    }
    spot ??= { x: parent.x + Math.cos(base) * (dist + 460), y: parent.y + Math.sin(base) * (dist + 460) }
    boxes.push({ ...spot, w, h })
    return spot
  })
}

/** (cx, cy) 근처의 빈 자리 (잇기 노드: 두 가지 사이 가운데부터) */
export function placeNear(map, cx, cy, probe, measure) {
  const { w, h } = boxFor(probe, 1, measure)
  const boxes = placedBoxes(map, measure)
  if (!overlaps(boxes, cx, cy, w, h)) return { x: cx, y: cy }
  for (let ring = 1; ring < 10; ring++) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2
      const x = cx + Math.cos(a) * ring * 50
      const y = cy + Math.sin(a) * ring * 50
      if (!overlaps(boxes, x, y, w, h)) return { x, y }
    }
  }
  return { x: cx, y: cy + 520 }
}
