// [팀 기능] 마인드맵 가지 넓히기: 더 뻗기 · 엉뚱하게 · 직접 쓰기 · 잇기 · 접기 · 이름 고치기 · 지우기 (기술 스펙 4.4, 8.2)
// 각 동작은 (필요하면 API를 부르고) → model로 새 map을 만들고 → store에 넣는다.
//
// store에서 쓰는 값
//   map, mapTitle
//   mapSel       고른 가지 id
//   mapBusy      AI가 넓히는 중인 가지 id (그 가지에 스피너)
//   mapLinkFrom  '잇기'로 고른 첫 가지 id
//   mapSheet     { mode: 'add' | 'rename', target } 글 쓰는 칸
//   mapMoreOpen  '더보기' 메뉴가 열렸는지
//   mapWild      { mash, startedAt } '엉뚱하게' 리트리버 자판
import { apiPost } from '../../core/api.js'
import { wait } from '../../core/aiGate.js'
import { makeMash } from '../../../shared/mash.js'
import {
  addChildren, addBridge, renameNode, toggleOpen, removeNode, countSubtree, childrenOf, pathTo, shortLabel,
} from './model.js'
import { placeNew, placeNear } from './layout.js'
import { measure } from './render.js'

export const LABEL_MAX = 20 // 직접 쓰기 · 이름 고치기 글자 수
const MIN_WILD_MS = 1200 // 리트리버 자판은 이만큼은 보여 준다

/**
 * @param {ReturnType<typeof import('../../core/store.js').createStore>} store
 * @param {{
 *   gate: ReturnType<typeof import('../../core/aiGate.js').createAiGate>,
 *   notify: (message: string) => void,
 *   focusOn: (ids: string[]) => void,
 *   onClose: () => void,
 *   wildMash?: (path: string[]) => string | null,  발표 페이지가 녹화 때와 같은 난타를 내놓는다 (js/demo/)
 * }} deps
 */
export function createMapActions(store, { gate, notify, focusOn, onClose, wildMash = () => null }) {
  const get = () => store.get()

  /** 서버에 보낼 가지 정보: 가운데 → 대상 경로(최대 6단계), 이미 있는 하위 가지(최대 12개) */
  function branchInfo(map, id) {
    const full = pathTo(map, id).map((label) => label.slice(0, 30))
    const path = full.length > 6 ? [full[0], ...full.slice(-5)] : full
    const siblings = childrenOf(map, id).map((childId) => map.nodes[childId].label.slice(0, 30)).slice(0, 12)
    return { idea: { title: get().mapTitle.slice(0, 60) }, path, siblings }
  }

  const canAct = (id) => {
    const s = get()
    return Boolean(s.map?.nodes[id]) && !s.busy
  }

  /** AI 응답으로 하위 가지를 붙인다. 그 사이 가지가 지워졌으면 아무것도 안 한다. */
  function attach(parentId, items, message) {
    const map = get().map
    if (!map?.nodes[parentId]) return
    const spots = placeNew(map, parentId, items, measure)
    const { map: next, ids } = addChildren(map, parentId, items, spots)
    store.set({ map: next })
    focusOn([parentId, ...ids])
    notify(message(ids.length))
  }

  function finish(res, onOk) {
    store.set({ mapBusy: null, mapWild: null })
    if (res.status === 'ok') onOk(res.value)
    else if (res.status === 'error') notify(res.error?.message || '잠깐 문제가 생겼어요. 다시 시도해 주세요.')
  }

  /** 더 뻗기: 이 가지를 한 단계 더 구체화하는 하위 가지 2~3개 */
  async function grow(id) {
    if (!canAct(id)) return
    const map = get().map
    const res = await gate.run({ mapBusy: id, mapSel: null, mapMoreOpen: false },
      (signal) => apiPost('/map/grow', branchInfo(map, id), { signal }))
    finish(res, (data) => {
      const kind = id === map.rootId ? 'aspect' : 'plain'
      attach(id, data.children.map((c) => ({ kind, label: c.label, icon: c.icon, by: 'ai' })), (n) => `가지 ${n}개를 뻗었어요`)
    })
  }

  /** 엉뚱하게: 리트리버가 새 난타를 치고, AI가 그 조각을 이 가지와 먼 단어로 읽어 붙인다. */
  async function wild(id) {
    if (!canAct(id)) return
    const map = get().map
    const info = branchInfo(map, id)
    const mash = wildMash(info.path) ?? makeMash()
    const startedAt = Date.now()
    const res = await gate.run({ mapBusy: id, mapSel: null, mapMoreOpen: false, mapWild: { mash, startedAt } }, async (signal) => {
      const data = await apiPost('/map/wild', { ...info, mash }, { signal })
      await wait(MIN_WILD_MS - (Date.now() - startedAt), signal)
      signal.throwIfAborted()
      return data
    })
    finish(res, (data) => {
      const items = data.children.map((c) => ({ kind: 'frag', label: c.label, icon: c.icon, jamo: c.jamo, verified: c.verified, by: 'retriever' }))
      attach(id, items, (n) => `리트리버가 조각 ${n}개를 물어 왔어요`)
    })
  }

  /** 잇기: 두 가지를 섞은 새 아이디어 노드 */
  async function bridge(a, b) {
    const map = get().map
    if (!map?.nodes[a] || !map.nodes[b] || get().busy) return
    const body = { idea: { title: get().mapTitle.slice(0, 60) }, a: { path: branchInfo(map, a).path }, b: { path: branchInfo(map, b).path } }
    const res = await gate.run({ mapBusy: b, mapLinkFrom: null, mapSel: null }, (signal) => apiPost('/map/bridge', body, { signal }))
    finish(res, (data) => {
      const now = get().map
      if (!now?.nodes[a] || !now.nodes[b]) return
      const A = now.nodes[a]
      const B = now.nodes[b]
      const probe = { kind: 'bridge', label: data.label, sub: `${shortLabel(A.label)} × ${shortLabel(B.label)}` }
      const spot = placeNear(now, (A.x + B.x) / 2, (A.y + B.y) / 2, probe, measure)
      const { map: next, id } = addBridge(now, a, b, data, spot)
      if (!id) return
      store.set({ map: next })
      focusOn([a, b, id])
      notify('두 가지를 이어 새 아이디어를 만들었어요')
    })
  }

  /** 가지를 누름 (빈 곳이면 id = null) */
  function tap(id) {
    const s = get()
    if (!s.map || s.readOnly || s.mapSheet || s.mapBusy) return
    if (s.mapLinkFrom) {
      if (id === null) return
      if (id === s.mapLinkFrom || id === s.map.rootId) return notify('다른 가지를 골라 주세요')
      return bridge(s.mapLinkFrom, id)
    }
    if (id === null) {
      if (s.mapSel || s.mapMoreOpen) store.set({ mapSel: null, mapMoreOpen: false })
      return
    }
    store.set({ mapSel: s.mapSel === id ? null : id, mapMoreOpen: false })
  }

  function openSheet(mode, id) {
    if (!get().map?.nodes[id]) return
    store.set({ mapSheet: { mode, target: id }, mapSel: null, mapMoreOpen: false })
  }

  /** 글 칸 확인: 직접 쓰기면 새 가지, 이름 고치기면 이름만 바꾼다. */
  function submitSheet(text) {
    const { map, mapSheet: sheet } = get()
    const label = String(text).trim().replace(/\s+/g, ' ').slice(0, LABEL_MAX)
    if (!sheet || !label || !map?.nodes[sheet.target]) return
    store.set({ mapSheet: null })
    if (sheet.mode === 'rename') {
      store.set({ map: renameNode(map, sheet.target, label) })
      return
    }
    const item = { kind: 'mine', label, icon: 'pencil', by: 'user' }
    const [spot] = placeNew(map, sheet.target, [item], measure)
    const { map: next, ids } = addChildren(map, sheet.target, [item], [spot])
    store.set({ map: next })
    focusOn([sheet.target, ...ids])
  }

  function fold(id) {
    const map = get().map
    if (!map?.nodes[id]) return
    store.set({ map: toggleOpen(map, id), mapMoreOpen: false })
  }

  function remove(id) {
    const map = get().map
    if (!map?.nodes[id] || id === map.rootId) return
    const count = countSubtree(map, id)
    store.set({ map: removeNode(map, id), mapSel: null, mapMoreOpen: false })
    notify(count > 1 ? `가지 ${count}개를 지웠어요` : '가지를 지웠어요')
  }

  /** Esc: 가장 위에 열린 것부터 닫는다. 다 닫혀 있으면 채팅으로 돌아간다. */
  function escape() {
    const s = get()
    if (s.mapSheet) store.set({ mapSheet: null })
    else if (s.mapLinkFrom) store.set({ mapLinkFrom: null })
    else if (s.mapMoreOpen) store.set({ mapMoreOpen: false })
    else if (s.mapSel) store.set({ mapSel: null })
    else if (!s.readOnly) onClose()
  }

  return {
    tap,
    grow,
    wild,
    openSheet,
    submitSheet,
    closeSheet: () => store.set({ mapSheet: null }),
    startLink: (id) => store.set({ mapLinkFrom: id, mapSel: null, mapMoreOpen: false }),
    cancelLink: () => store.set({ mapLinkFrom: null }),
    deselect: () => store.set({ mapSel: null, mapMoreOpen: false }),
    toggleMore: () => store.set((s) => ({ mapMoreOpen: !s.mapMoreOpen })),
    fold,
    remove,
    escape,
  }
}
