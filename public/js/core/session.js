// 지금 보고 있는 대화와 마인드맵을 bb.v1.current에 자동 저장하고, 새로고침하면 되살린다. (기술 스펙 4.2)
// 쓰기는 값이 바뀐 뒤 300ms 동안 더 바뀌지 않을 때 한 번만 한다. 페이지를 떠날 때는 바로 쓴다.
import { load, save } from './storage.js'
import { reviveMessages } from './chatState.js'

const KEY = 'current'
const FIELDS = ['msgs', 'seq', 'mode', 'map', 'mapTitle', 'mapKind', 'savedId']
const MODES = new Set(['combo', 'random'])

/**
 * 저장해 둔 대화를 읽는다. 없거나 형식이 틀리면 빈 객체.
 * @param {(map: any) => boolean} isValidMap 마인드맵 검사 (팀 기능이 넘겨준다)
 */
export function loadSession(isValidMap) {
  const raw = load(KEY, null)
  if (!raw || raw.v !== 1) return {}
  const msgs = reviveMessages(raw.msgs)
  // 다음 메시지 id가 겹치지 않게 순번은 가장 큰 id보다 크게 둔다.
  const maxId = Math.max(0, ...msgs.map((m) => Number.parseInt(m.id.slice(1), 10) || 0))
  return {
    msgs,
    seq: Math.max(Number.isInteger(raw.seq) ? raw.seq : 0, maxId),
    mode: MODES.has(raw.mode) ? raw.mode : null,
    map: isValidMap(raw.map) ? raw.map : null,
    mapTitle: typeof raw.mapTitle === 'string' ? raw.mapTitle : '',
    mapKind: MODES.has(raw.mapKind) ? raw.mapKind : null,
    savedId: typeof raw.savedId === 'string' ? raw.savedId : null,
  }
}

/**
 * store가 바뀔 때마다 (잠깐 기다렸다가) 저장한다.
 * @param {ReturnType<typeof import('./store.js').createStore>} store
 * @param {{ delay?: number, skip?: (state: any) => boolean }} [options] skip: 저장하지 않을 때 (보기 전용 공유 링크 등)
 */
export function keepSession(store, { delay = 300, skip = () => false } = {}) {
  let timer = 0
  const write = () => {
    timer = 0
    const state = store.get()
    if (skip(state)) return
    const snapshot = { v: 1 }
    for (const field of FIELDS) snapshot[field] = state[field]
    save(KEY, snapshot)
  }
  store.subscribe((state, prev) => {
    if (skip(state) || FIELDS.every((field) => state[field] === prev[field])) return
    clearTimeout(timer)
    timer = setTimeout(write, delay)
  })
  window.addEventListener('pagehide', () => {
    if (!timer) return
    clearTimeout(timer)
    write()
  })
}
