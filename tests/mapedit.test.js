// 마인드맵 가지 넓히기: 트리 바꾸기 · 빈자리 배치 (화면 없이)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createMap, addChildren, addBridge, renameNode, toggleOpen, removeNode, countSubtree,
  childrenOf, isVisible, visibleIds, pathTo, shortLabel, depthOf,
} from '../public/js/team/mindmap/model.js'
import { placeNew, placeNear, nodeBox, boxFor } from '../public/js/team/mindmap/layout.js'
import { createMockProvider } from '../server/ai/mock.js'

const measure = (text) => [...text].reduce((w, ch) => w + (ch === ' ' ? 4 : 10), 0)
const { data } = await createMockProvider({ delayMs: [0, 0] }).generate('combo', { category: '음식 개발', words: ['레몬', '치즈', '꿀'] })
const fresh = () => createMap({ id: 'm1', kind: 'combo', ...data })
const item = (label, kind = 'plain') => ({ kind, label, icon: 'bulb', by: 'ai' })

/** 보이는 노드끼리 겹치는 쌍 */
function overlaps(map) {
  const boxes = visibleIds(map).map((id) => ({ id, x: map.nodes[id].x, y: map.nodes[id].y, ...nodeBox(map, id, measure) }))
  const hits = []
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) hits.push([a.id, b.id])
    }
  }
  return hits
}

test('addChildren: 새 map을 돌려주고, 원래 map은 그대로다. 접힌 부모는 편다', () => {
  const map = fresh()
  const parent = childrenOf(map, 'r')[0]
  const folded = toggleOpen(map, parent)
  const { map: next, ids } = addChildren(folded, parent, [item('가'), item('나')], [{ x: 0, y: 0 }, { x: 10, y: 10 }])
  assert.deepEqual(ids, ['n17', 'n18'])
  assert.equal(next.nodes[parent].open, true)
  assert.equal(childrenOf(next, parent).length, 5)
  assert.equal(childrenOf(map, parent).length, 3, '원래 map은 안 바뀐다')
  assert.equal(map.nodes.n17, undefined)
  assert.equal(depthOf(next, 'n17'), 2)
})

test('renameNode · toggleOpen: 가운데는 접을 수 없다', () => {
  const map = fresh()
  const id = childrenOf(map, 'r')[1]
  assert.equal(renameNode(map, id, '새 이름').nodes[id].label, '새 이름')
  assert.equal(map.nodes[id].label, '치즈')
  assert.equal(toggleOpen(map, 'r'), map)
  const folded = toggleOpen(map, id)
  assert.equal(visibleIds(folded).length, visibleIds(map).length - 2)
})

test('pathTo · shortLabel', () => {
  const map = fresh()
  const first = childrenOf(map, 'r')[0]
  const kid = childrenOf(map, first)[0]
  assert.deepEqual(pathTo(map, kid), [map.nodes.r.label, '레몬', map.nodes[kid].label])
  assert.equal(shortLabel('비 · 날씨'), '비')
  assert.equal(shortLabel('더 키워 보기'), '더 키워')
  assert.equal(shortLabel('공공도서관프로젝트'), '공공도서관프')
})

test('addBridge: 두 가지를 잇고, 가운데와는 잇지 않는다. 트리 자식으로 치지 않는다', () => {
  const map = fresh()
  const [a, b] = childrenOf(map, 'r')
  const { map: next, id } = addBridge(map, a, b, { label: '레몬 치즈 케이크', summary: 's', icon: 'link' }, { x: 260, y: 270 })
  assert.equal(next.nodes[id].kind, 'bridge')
  assert.equal(next.nodes[id].sub, '레몬 × 치즈')
  assert.deepEqual(next.links, [{ bridgeId: id, a, b }])
  assert.equal(childrenOf(next, 'r').length, 5, '잇기 노드는 가운데의 자식이 아니다')
  assert.equal(addBridge(map, a, 'r', { label: 'x' }, { x: 0, y: 0 }).id, null)
  assert.equal(addBridge(map, a, a, { label: 'x' }, { x: 0, y: 0 }).id, null)
})

test('잇기 노드는 이은 두 가지가 모두 보일 때만 보인다', () => {
  const map = fresh()
  const [a, b] = childrenOf(map, 'r')
  const kid = childrenOf(map, a)[0]
  const { map: linked, id } = addBridge(map, kid, b, { label: '잇기', summary: '', icon: 'link' }, { x: 0, y: 0 })
  assert.equal(isVisible(linked, id), true)
  assert.equal(isVisible(toggleOpen(linked, a), id), false, 'kid가 접히면 잇기 노드도 숨는다')
})

test('removeNode: 아래 가지와 걸린 잇기 노드까지 지운다. 가운데는 못 지운다', () => {
  const map = fresh()
  const [a, b, c] = childrenOf(map, 'r')
  const { map: linked, id: bridgeId } = addBridge(map, a, b, { label: '잇기', summary: '', icon: 'link' }, { x: 0, y: 0 })
  const { map: grown } = addChildren(linked, bridgeId, [item('잇기 아래')], [{ x: 1, y: 1 }])
  assert.equal(countSubtree(grown, a), 1 + 3 + 1 + 1, '자기 + 하위 3 + 잇기 노드 + 잇기 아래')
  const next = removeNode(grown, a)
  assert.equal(next.nodes[a], undefined)
  assert.equal(next.nodes[bridgeId], undefined)
  assert.deepEqual(next.links, [])
  assert.ok(next.nodes[b] && next.nodes[c])
  assert.equal(next.order.length, grown.order.length - 6)
  assert.equal(removeNode(grown, 'r'), grown)
})

test('placeNew: 새 가지는 이미 있는 가지와 겹치지 않고, 서로도 겹치지 않는다', () => {
  let map = fresh()
  // 같은 가지에 세 번 넓히고, 가운데에도 넓혀 본다
  for (const target of [childrenOf(map, 'r')[0], childrenOf(map, 'r')[0], childrenOf(map, 'r')[2], 'r']) {
    const items = [item('새 가지 하나'), item('새 가지 둘'), item('조금 더 긴 새 가지 셋')].map((it) => ({ ...it, kind: target === 'r' ? 'aspect' : 'plain' }))
    const spots = placeNew(map, target, items, measure)
    map = addChildren(map, target, items, spots).map
  }
  assert.deepEqual(overlaps(map), [])
})

test('placeNew: 부모에서 한 고리(하위 가지 125px, 첫 가지 215px) 이상 떨어진 곳에 놓는다', () => {
  const map = fresh()
  const top = childrenOf(map, 'r')[0]
  const dist = (p, q) => Math.hypot(p.x - q.x, (p.y - q.y) / 1.1)
  const [kidSpot] = placeNew(map, top, [item('하위')], measure)
  assert.ok(dist(kidSpot, map.nodes[top]) >= 125 - 0.01)
  const [firstSpot] = placeNew(map, 'r', [item('새 관점', 'aspect')], measure)
  assert.ok(dist(firstSpot, map.nodes.r) >= 215 - 0.01)
})

test('placeNear: 두 가지 사이 빈 곳에 잇기 노드를 놓는다', () => {
  const map = fresh()
  const probe = { kind: 'bridge', label: '레몬 치즈 케이크', sub: '레몬 × 치즈' }
  const spot = placeNear(map, 195, 420, probe, measure) // 가운데 루트 자리 → 비켜서 놓여야 한다
  const { map: next } = addBridge(map, childrenOf(map, 'r')[0], childrenOf(map, 'r')[1], { label: probe.label, summary: '', icon: 'link' }, spot)
  assert.deepEqual(overlaps(next), [])
  assert.equal(boxFor(probe, 1, measure).shape, 'bridge')
})
