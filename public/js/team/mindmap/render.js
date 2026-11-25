// [팀 기능] 마인드맵을 SVG로 그린다. 노드까지 전부 SVG라서 나중에 PNG로 그대로 내보낼 수 있다. (기술 스펙 8.2)
// 색은 CSS(mindmap.css)가 클래스로 입힌다. 여기서는 모양과 자리만 정한다.
import { s } from '../../core/dom.js'
import { ICON_PATHS } from '../../../shared/icons.js'
import { childrenOf, depthOf, visibleIds } from './model.js'
import { nodeBox, curve } from './layout.js'

/** canvas로 글자 폭을 잰다. 폰트가 아직 안 왔으면 대신 쓰는 글꼴 폭으로 잰다. */
const canvas = document.createElement('canvas').getContext('2d')
const widths = new Map()
export function measure(text, font) {
  const key = `${font}|${text}`
  if (!widths.has(key)) {
    canvas.font = `${font}, sans-serif`
    widths.set(key, canvas.measureText(text).width)
  }
  return widths.get(key)
}
/** 웹폰트가 늦게 도착하면 잰 값을 버리고 다시 잰다. */
export const clearMeasureCache = () => widths.clear()

/**
 * 마인드맵 전체(선 + 노드)를 그린 <g>를 돌려준다.
 * @param {import('./model.js').MindMap} map
 * @param {{ selected?: string | null, busy?: string | null, linkFrom?: string | null, fresh?: Set<string>, presenter?: boolean }} [marks]
 *   fresh: 이번에 새로 생긴 노드. 이 노드만 나타나는 애니메이션을 한다.
 *   presenter: 발표 모드. 조각 가지에 읽은 자모를 붙인다.
 */
export function drawMap(map, marks = {}) {
  const ids = visibleIds(map)
  const shown = new Set(ids)
  const trunk = []
  const twigs = []
  const bridges = []
  for (const id of ids) {
    const node = map.nodes[id]
    if (node.kind === 'bridge') {
      const link = map.links.find((l) => l.bridgeId === id)
      if (link) bridges.push(curve(map.nodes[link.a], node), curve(map.nodes[link.b], node))
      continue
    }
    const parent = node.parentId ? map.nodes[node.parentId] : null
    if (!parent || !shown.has(parent.id)) continue
    ;(parent.kind === 'root' ? trunk : twigs).push(curve(parent, node))
  }

  let order = 0
  return s('g', { class: 'bb-map__content' },
    s('g', { class: 'bb-map__edges', 'aria-hidden': 'true' },
      s('path', { class: 'bb-edge bb-edge--trunk', d: trunk.join(' ') }),
      s('path', { class: 'bb-edge bb-edge--twig', d: twigs.join(' ') }),
      s('path', { class: 'bb-edge bb-edge--bridge', d: bridges.join(' ') }),
    ),
    s('g', { class: 'bb-map__nodes' }, ids.map((id) => {
      const fresh = !marks.fresh || marks.fresh.has(id)
      return drawNode(map, id, marks, fresh ? order++ : -1)
    })),
  )
}

function drawNode(map, id, marks, popIndex) {
  const node = map.nodes[id]
  const box = nodeBox(map, id, measure)
  const body =
    box.shape === 'root' ? rootBody(box)
    : box.shape === 'big' ? bigBody(node, box)
    : box.shape === 'bridge' ? bridgeBody(node, box)
    : smallBody(node, box)
  const hidden = node.open ? 0 : childrenOf(map, id).length
  const selected = marks.selected === id
  const radius = box.shape === 'small' ? box.h / 2 : box.shape === 'root' ? 20 : box.shape === 'big' ? 16 : 14

  // 바깥 <g>는 자리만, 안쪽 <g>는 나타나는 애니메이션만 맡는다. (CSS 애니메이션이 자리 transform을 덮지 않게)
  const inner = s('g', {
    class: ['bb-node__body', popIndex >= 0 && 'is-new'],
    style: popIndex >= 0 ? { 'animation-delay': `${Math.min(popIndex, 20) * 25}ms` } : null,
  },
    s('rect', { class: 'bb-node__ring', x: -box.w / 2 - 4, y: -box.h / 2 - 4, width: box.w + 8, height: box.h + 8, rx: radius + 4 }),
    body,
    hidden > 0 && badge(`+${hidden}`, box),
    marks.presenter && node.jamo && jamoTag(node, box),
    marks.busy === id && spinner(box),
  )
  return s('g', {
    class: [
      'bb-node', `bb-node--${box.shape}`, `bb-node--${node.kind}`,
      selected && 'is-selected', marks.linkFrom === id && 'is-link-source', marks.busy === id && 'is-busy',
    ],
    transform: `translate(${node.x.toFixed(1)} ${node.y.toFixed(1)})`,
    role: 'button',
    tabindex: '0',
    'aria-pressed': String(selected),
    'aria-label': hidden > 0 ? `${node.label}, 접힌 가지 ${hidden}개` : node.label,
    'data-node': id,
    'data-depth': depthOf(map, id),
  }, inner)
}

function rootBody(box) {
  const { w, h, lines } = box
  const top = -h / 2
  return [
    s('rect', { class: 'bb-node__card', x: -w / 2, y: top, width: w, height: h, rx: 20 }),
    s('text', { class: 'bb-node__eyebrow', x: 0, y: top + 12 + 11.5 }, '아이디어'),
    textLines(lines, 'bb-node__label', 0, top + 12 + 15 + 2 + 15.5, 21.7),
  ]
}

function bigBody(node, box) {
  const { w, h, lines } = box
  const top = -h / 2
  const tileY = top + 9 + 15
  return [
    s('rect', { class: 'bb-node__card', x: -w / 2, y: top, width: w, height: h, rx: 16 }),
    s('circle', { class: 'bb-node__tile', cx: 0, cy: tileY, r: 15 }),
    icon(node.kind === 'mine' ? 'pencil' : node.icon, 0, tileY, 18),
    textLines(lines, 'bb-node__label', 0, tileY + 15 + 4 + 15, 19.5),
  ]
}

function smallBody(node, box) {
  const { w, h, lines } = box
  const hasIcon = node.kind === 'frag' || node.kind === 'mine'
  return [
    s('rect', { class: 'bb-node__card', x: -w / 2, y: -h / 2, width: w, height: h, rx: h / 2 }),
    hasIcon && icon(node.kind === 'mine' ? 'pencil' : node.icon, -w / 2 + 13 + 7, 0, 14),
    s('text', { class: 'bb-node__label', x: hasIcon ? 10 : 0, y: 4.5 }, lines[0]),
  ]
}

/** 잇기 노드: 위에 '가지A × 가지B', 아래에 새 아이디어 이름 (왼쪽 정렬) */
function bridgeBody(node, box) {
  const { w, h, lines } = box
  const left = -w / 2 + 12
  const top = -h / 2
  return [
    s('rect', { class: 'bb-node__card', x: -w / 2, y: top, width: w, height: h, rx: 14 }),
    icon('link', left + 6, top + 8 + 7, 12),
    s('text', { class: 'bb-node__sub', x: left + 17, y: top + 8 + 11 }, node.sub ?? ''),
    textLines(lines, 'bb-node__label', left, top + 8 + 14 + 2 + 13.5, 18),
  ]
}

/** 접힌 가지 수 */
function badge(text, box) {
  const w = Math.max(26, text.length * 7 + 14)
  const x = box.w / 2 - w / 2 + 6
  const y = box.h / 2 - 7
  return s('g', { class: 'bb-node__badge', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` },
    s('rect', { x: -w / 2, y: -11, width: w, height: 22, rx: 11 }),
    s('text', { x: 0, y: 4 }, text),
  )
}

/** 발표 모드: 읽은 자모. 난타 안에 없는 조각이면 줄을 긋는다. */
function jamoTag(node, box) {
  const text = node.verified === false ? `${node.jamo} ✕` : node.jamo
  const w = [...text].length * 11 + 12
  const x = -box.w / 2 + w / 2 + 6
  const y = -box.h / 2 - 2
  return s('g', { class: ['bb-node__jamo', node.verified === false && 'is-unverified'], transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` },
    s('rect', { x: -w / 2, y: -10, width: w, height: 20, rx: 6 }),
    s('text', { x: 0, y: 4 }, text),
  )
}

/** AI가 이 가지를 넓히는 중 */
function spinner(box) {
  return s('g', { class: 'bb-node__spin-at', transform: `translate(${(box.w / 2 - 3).toFixed(1)} ${(-box.h / 2 + 3).toFixed(1)})` },
    s('g', { class: 'bb-node__spin' },
      s('circle', { class: 'bb-node__spin-track', r: 9 }),
      s('circle', { class: 'bb-node__spin-arc', r: 9, 'stroke-dasharray': '14 43' }),
    ),
  )
}

/** 여러 줄 글. 첫 줄의 글자 아랫선이 firstBaseline에 온다. */
function textLines(lines, cls, x, firstBaseline, lineHeight) {
  return s('text', { class: cls, x, y: firstBaseline },
    lines.map((line, i) => s('tspan', { x, dy: i === 0 ? 0 : lineHeight }, line)))
}

/** 24×24 아이콘을 (cx, cy)를 가운데로 size 크기로 놓는다. */
function icon(name, cx, cy, size) {
  const k = size / 24
  return s('path', {
    class: 'bb-node__icon',
    d: ICON_PATHS[name] ?? ICON_PATHS.bulb,
    transform: `translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${k})`,
  })
}
