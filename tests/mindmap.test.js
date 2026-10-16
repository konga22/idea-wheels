// 마인드맵 트리 · 크기 계산 · 보는 위치 계산 (화면 없이)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMap, childrenOf, depthOf, isVisible, visibleIds, ROOT_POS, SEED_SLOTS } from '../public/js/team/mindmap/model.js'
import { wrapText, nodeBox, boundsOf, curve } from '../public/js/team/mindmap/layout.js'
import { fitView, zoomAt, pinchView, clampZoom, viewTransform, ZOOM_MAX, ZOOM_MIN } from '../public/js/team/mindmap/viewport.js'
import { createMockProvider } from '../server/ai/mock.js'

// 한 글자 = 10px, 띄어쓰기 = 4px 로 재는 가짜 measure
const measure = (text) => [...text].reduce((w, ch) => w + (ch === ' ' ? 4 : 10), 0)

const mock = createMockProvider({ delayMs: [0, 0] })
const { data: decoded } = await mock.generate('decode', { topic: '앱 만들기', mash: 'ㅂㅣㅂㅣㅂㅣㅂㅣ' })
const randomMap = () => createMap({ id: 'm9', kind: 'random', ...decoded })

test('createMap: 루트 + 첫 가지 5개(정해진 자리) + 하위 가지 11개', () => {
  const map = randomMap()
  assert.equal(map.id, 'm9')
  assert.equal(map.kind, 'random')
  assert.equal(map.nodes.r.label, decoded.idea.rootLabel)
  assert.deepEqual({ x: map.nodes.r.x, y: map.nodes.r.y }, ROOT_POS)

  const firsts = childrenOf(map, 'r')
  assert.equal(firsts.length, 5)
  firsts.forEach((id, i) => {
    const node = map.nodes[id]
    assert.deepEqual([node.x, node.y], SEED_SLOTS[i])
    assert.equal(node.label, decoded.seed.branches[i].label)
    assert.equal(depthOf(map, id), 1)
  })
  assert.deepEqual(firsts.map((id) => childrenOf(map, id).length), [3, 2, 2, 2, 2])
  assert.equal(map.order.length, 16)
})

test('createMap: 조각 가지는 자모를 갖고, 리트리버가 찾은 것으로 남는다', () => {
  const map = randomMap()
  const frags = childrenOf(map, 'r').map((id) => map.nodes[id]).filter((n) => n.kind === 'frag')
  assert.equal(frags.length, 3)
  for (const frag of frags) {
    assert.ok(frag.jamo)
    assert.equal(frag.by, 'retriever')
  }
  const plain = map.nodes[childrenOf(map, childrenOf(map, 'r')[0])[0]]
  assert.equal(plain.kind, 'plain')
  assert.equal(depthOf(map, plain.id), 2)
})

test('isVisible: 접힌 가지 아래는 숨는다', () => {
  const map = randomMap()
  const first = childrenOf(map, 'r')[0]
  const kid = childrenOf(map, first)[0]
  assert.equal(isVisible(map, kid), true)
  map.nodes[first].open = false
  assert.equal(isVisible(map, kid), false)
  assert.equal(isVisible(map, first), true)
  assert.equal(visibleIds(map).length, 17 - 3)
  assert.equal(visibleIds(map)[0], 'r', '루트를 먼저 그린다')
})

test('wrapText: 띄어쓰기에서 나누고, 긴 단어는 글자로 자르고, 줄이 넘치면 … ', () => {
  assert.deepEqual(wrapText('비 · 날씨', 100, '', measure), ['비 · 날씨'])
  assert.deepEqual(wrapText('강수 예보 알림', 50, '', measure), ['강수 예보', '알림'])
  assert.deepEqual(wrapText('가나다라마바사', 30, '', measure), ['가나다', '라마…'])
  assert.deepEqual(wrapText('하나 둘 셋 넷', 20, '', measure, 2), ['하나', '둘…'])
})

test('nodeBox: 루트는 최대 200px, 첫 가지는 132px 카드, 하위 가지는 글자 폭만큼', () => {
  const map = randomMap()
  const root = nodeBox(map, 'r', measure)
  assert.equal(root.shape, 'root')
  assert.ok(root.w <= 200)

  const first = childrenOf(map, 'r')[0]
  const big = nodeBox(map, first, measure)
  assert.equal(big.shape, 'big')
  assert.equal(big.w, 132)

  const kid = childrenOf(map, first)[0]
  const small = nodeBox(map, kid, measure)
  assert.equal(small.shape, 'small')
  assert.equal(small.h, 34)
  assert.equal(small.w, measure(map.nodes[kid].label) + 26)
})

test('boundsOf · curve', () => {
  const map = randomMap()
  const b = boundsOf(map, visibleIds(map), measure)
  assert.ok(b.x0 < 28 && b.x1 > 362 && b.y0 < 62 && b.y1 > 718)
  assert.equal(curve({ x: 0, y: 0 }, { x: 100, y: 0 }), 'M0.0 0.0 Q50.0 12.0 100.0 0.0')
})

test('fitView: 마인드맵을 위아래 막대 사이 빈 곳 한가운데에, 100%를 넘지 않게', () => {
  const size = { w: 375, h: 812 }
  const insets = { top: 124, bottom: 92, side: 12 }
  const bounds = { x0: 0, x1: 390, y0: 40, y1: 740 }
  const v = fitView(bounds, size, insets)
  assert.ok(v.z < 1 && v.z >= ZOOM_MIN)
  // 사각형 네 모서리가 빈 곳 안에 들어온다
  const screen = (p) => ({ x: size.w / 2 + v.x + (p.x - ROOT_POS.x) * v.z, y: size.h / 2 + v.y + (p.y - ROOT_POS.y) * v.z })
  const tl = screen({ x: bounds.x0, y: bounds.y0 })
  const br = screen({ x: bounds.x1, y: bounds.y1 })
  assert.ok(tl.x >= insets.side - 0.5 && br.x <= size.w - insets.side + 0.5)
  assert.ok(tl.y >= insets.top - 0.5 && br.y <= size.h - insets.bottom + 0.5)

  const small = fitView({ x0: 150, x1: 240, y0: 400, y1: 440 }, size, insets)
  assert.equal(small.z, 1, '작은 마인드맵은 키우지 않는다')
})

test('zoomAt: 누른 점은 제자리에 있고, 배율은 50~250%', () => {
  const size = { w: 400, h: 800 }
  const view = { x: 10, y: -20, z: 1 }
  const p = { x: 300, y: 500 }
  const next = zoomAt(view, p, 2, size)
  const worldX = (v) => (p.x - size.w / 2 - v.x) / v.z
  const worldY = (v) => (p.y - size.h / 2 - v.y) / v.z
  assert.ok(Math.abs(worldX(view) - worldX(next)) < 1e-9)
  assert.ok(Math.abs(worldY(view) - worldY(next)) < 1e-9)
  assert.equal(zoomAt(view, p, 99, size).z, ZOOM_MAX)
  assert.equal(clampZoom(0.1), ZOOM_MIN)
})

test('pinchView: 두 손가락을 벌리면 커지고, 같이 움직이면 따라 움직인다', () => {
  const size = { w: 400, h: 800 }
  const start = { x: 0, y: 0, z: 1 }
  const wider = pinchView(start, { x: 150, y: 400 }, { x: 250, y: 400 }, { x: 100, y: 400 }, { x: 300, y: 400 }, size)
  assert.equal(wider.z, 2)
  const moved = pinchView(start, { x: 150, y: 400 }, { x: 250, y: 400 }, { x: 170, y: 430 }, { x: 270, y: 430 }, size)
  assert.equal(moved.z, 1)
  assert.deepEqual([moved.x, moved.y], [20, 30])
})

test('viewTransform: view가 0이면 루트가 화면 한가운데', () => {
  assert.equal(viewTransform({ x: 0, y: 0, z: 1 }, { w: 390, h: 840 }), 'translate(0.0px, 0.0px) scale(1.000)')
})
