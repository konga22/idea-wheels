// [팀 기능] 마인드맵 트리. 순수 함수라서 node:test로 검사한다. (기술 스펙 4.1, 8.2)
//
// MindMap = { id, rootId: 'r', nodes: { [id]: MapNode }, order: string[], links: [], seq: number, kind }
//   id: 어느 아이디어의 마인드맵인지 (결과 카드 메시지 id). 가지를 고쳐도 그대로다.
// MapNode = { id, parentId, kind, label, icon, jamo?, verified?, x, y, open, by }
//   jamo · verified: 난타에서 읽은 조각과, 그 조각이 난타 안에 정말 있는지 (발표 모드가 보여 준다)
//   kind: 'root' | 'frag' | 'word' | 'aspect' | 'plain' | 'mine' | 'bridge'
//   x, y: 마인드맵 좌표. 루트가 (195, 420)이고 390×844 화면을 기준으로 한 값이다.
//   by: 'ai' | 'retriever' | 'user'
// '잇기' 노드(bridge)는 트리 밖 노드다. parentId는 루트지만 루트의 자식으로 치지 않고,
// links의 두 가지(a, b)가 모두 보일 때만 보인다. 두 가지 중 하나를 지우면 같이 지워진다.
//
// 가지를 바꾸는 함수(addChildren 등)는 map을 고치지 않고 새 map을 돌려준다.

export const ROOT_POS = { x: 195, y: 420 }

// 첫 가지 5개 자리. 순서는 API 씨앗 순서와 같다: [1번, 2번, 더 키워 보기, 누가 쓰나, 3번] (프로토타입 좌표)
export const SEED_SLOTS = [[195, 215], [318, 320], [300, 560], [90, 560], [72, 320]]
// 각 첫 가지의 하위 가지 자리. 첫 가지만 3개다.
export const SEED_CHILD_SLOTS = [
  [[110, 112], [280, 112], [195, 62]],
  [[330, 200], [362, 428]],
  [[362, 668], [262, 718]],
  [[28, 668], [128, 718]],
  [[60, 200], [28, 428]],
]

/**
 * 서버가 준 아이디어와 씨앗으로 마인드맵을 만든다.
 * @param {{ id: string, kind: 'combo' | 'random', idea: { rootLabel: string }, seed: { branches: any[] }, fragments?: { jamo: string, verified?: boolean }[] }} result
 */
export function createMap({ id, kind, idea, seed, fragments = [] }) {
  const map = { id, rootId: 'r', nodes: {}, order: [], links: [], seq: 0, kind }
  map.nodes.r = { id: 'r', parentId: null, kind: 'root', label: idea.rootLabel, icon: 'bulb', ...ROOT_POS, open: true, by: 'ai' }

  seed.branches.slice(0, SEED_SLOTS.length).forEach((branch, i) => {
    const [x, y] = SEED_SLOTS[i]
    const branchId = addNode(map, map.rootId, {
      kind: branch.kind,
      label: branch.label,
      icon: branch.icon,
      ...(branch.jamo ? { jamo: branch.jamo, verified: Boolean(fragments.find((f) => f.jamo === branch.jamo)?.verified) } : {}),
      by: branch.kind === 'frag' ? 'retriever' : 'ai',
    }, x, y)
    branch.children.forEach((child, j) => {
      const slot = SEED_CHILD_SLOTS[i][j]
      if (slot) addNode(map, branchId, { kind: 'plain', label: child.label, icon: branch.icon, by: 'ai' }, slot[0], slot[1])
    })
  })
  return map
}

/** 가지를 하나 붙이고 새 id를 돌려준다. (만드는 중인 map을 직접 바꾼다) */
function addNode(map, parentId, data, x, y) {
  map.seq += 1
  const id = `n${map.seq}`
  map.nodes[id] = { id, parentId, open: true, x, y, ...data }
  map.order.push(id)
  return id
}

/** 트리 자식 (잇기 노드는 빼고) */
export function childrenOf(map, id) {
  return map.order.filter((childId) => map.nodes[childId]?.parentId === id && map.nodes[childId].kind !== 'bridge')
}

/** 루트 = 0, 첫 가지 = 1, … */
export function depthOf(map, id) {
  let depth = 0
  let node = map.nodes[id]
  while (node?.parentId) {
    depth += 1
    node = map.nodes[node.parentId]
  }
  return depth
}

/** 접힌 가지 아래에 있지 않은 노드인지. 잇기 노드는 이은 두 가지가 모두 보여야 보인다. */
export function isVisible(map, id) {
  let node = map.nodes[id]
  while (node?.parentId) {
    if (node.kind === 'bridge') {
      const link = map.links.find((l) => l.bridgeId === node.id)
      return Boolean(link) && isVisible(map, link.a) && isVisible(map, link.b)
    }
    const parent = map.nodes[node.parentId]
    if (!parent || !parent.open) return false
    node = parent
  }
  return Boolean(node)
}

/** 화면에 그릴 노드 id. 루트가 맨 앞이고 그다음은 만든 순서다. */
export function visibleIds(map) {
  return [map.rootId, ...map.order].filter((id) => isVisible(map, id))
}

/** 가운데 → id까지 가지 이름. 잇기 노드는 [가운데, 잇기 이름]이다. */
export function pathTo(map, id) {
  const path = []
  let node = map.nodes[id]
  while (node) {
    path.unshift(node.label)
    node = node.parentId ? map.nodes[node.parentId] : null
  }
  return path
}

const copy = (map) => ({ ...map, nodes: { ...map.nodes }, order: [...map.order], links: [...map.links] })

/**
 * 하위 가지 여러 개를 붙인다. 부모가 접혀 있으면 편다.
 * @param {{ kind: string, label: string, icon: string, jamo?: string, by: string }[]} items
 * @param {{ x: number, y: number }[]} spots items와 같은 순서의 자리
 * @returns {{ map: any, ids: string[] }}
 */
export function addChildren(map, parentId, items, spots) {
  if (!map.nodes[parentId]) return { map, ids: [] }
  const next = copy(map)
  next.nodes[parentId] = { ...next.nodes[parentId], open: true }
  const ids = items.map((item, i) => addNode(next, parentId, item, spots[i].x, spots[i].y))
  return { map: next, ids }
}

/** 두 가지(a, b)를 잇는 새 아이디어 노드를 붙인다. */
export function addBridge(map, a, b, { label, summary, icon }, spot) {
  const A = map.nodes[a]
  const B = map.nodes[b]
  if (!A || !B || a === b || a === map.rootId || b === map.rootId) return { map, id: null }
  const next = copy(map)
  const sub = `${shortLabel(A.label)} × ${shortLabel(B.label)}`
  const id = addNode(next, next.rootId, { kind: 'bridge', label, summary, sub, icon, by: 'ai' }, spot.x, spot.y)
  next.links.push({ bridgeId: id, a, b })
  return { map: next, id }
}

export function renameNode(map, id, label) {
  if (!map.nodes[id]) return map
  const next = copy(map)
  next.nodes[id] = { ...next.nodes[id], label }
  return next
}

/** 가지 접기 · 펼치기. 가운데는 접지 않는다. */
export function toggleOpen(map, id) {
  if (!map.nodes[id] || id === map.rootId) return map
  const next = copy(map)
  next.nodes[id] = { ...next.nodes[id], open: !next.nodes[id].open }
  return next
}

/** 가지를 지운다. 그 아래 가지와, 그 가지에 걸린 잇기 노드까지 같이 지운다. 가운데는 지울 수 없다. */
export function removeNode(map, id) {
  if (!map.nodes[id] || id === map.rootId) return map
  const kill = new Set()
  const walk = (target) => {
    if (kill.has(target) || !map.nodes[target]) return
    kill.add(target)
    for (const childId of map.order) if (map.nodes[childId].parentId === target) walk(childId)
    for (const link of map.links) if (link.a === target || link.b === target) walk(link.bridgeId)
  }
  walk(id)
  const next = copy(map)
  for (const target of kill) delete next.nodes[target]
  next.order = next.order.filter((target) => !kill.has(target))
  next.links = next.links.filter((link) => !kill.has(link.bridgeId))
  return next
}

/** 몇 개를 지우게 되는지 (확인 문구용) */
export function countSubtree(map, id) {
  return map.nodes[id] ? map.order.length - removeNode(map, id).order.length : 0
}

/** '비 · 날씨' → '비'. 6자보다 길면 낱말 단위로 줄인다 ('더 키워 보기' → '더 키워'). 한 낱말이 길면 앞 6자. */
export function shortLabel(label, max = 6) {
  const head = String(label).split(' · ')[0].trim()
  if ([...head].length <= max) return head
  let out = ''
  for (const word of head.split(/\s+/)) {
    const next = out ? `${out} ${word}` : word
    if ([...next].length > max) break
    out = next
  }
  return out || [...head].slice(0, max).join('')
}
