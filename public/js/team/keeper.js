// [팀 기능] 지금 아이디어를 보관함에 저장하기 · 빼기 · 보관함에서 열기.
// 저장한 아이디어는 마인드맵을 고칠 때마다 (잠깐 기다렸다가) 보관함 쪽도 같이 고친다.
//
// store에서 쓰는 값: msgs, map, mapTitle, mapKind, savedId(보관함 id, 저장 안 했으면 null)
import { createArchive, toRecord, newIdeaId } from './archive.js'

const SYNC_DELAY_MS = 300

/**
 * @param {ReturnType<typeof import('../core/store.js').createStore>} store
 * @param {{ storage: Parameters<typeof createArchive>[0], notify: (message: string) => void, resetView: object }} deps
 *   resetView: 아이디어를 열 때 같이 비울 마인드맵 편집 상태
 */
export function createKeeper(store, { storage, notify, resetView }) {
  const archive = createArchive(storage)
  const latestResult = (state) => state.msgs.findLast((m) => m.type === 'result') ?? null

  /** 지금 아이디어를 보관함 형식으로 (이미 저장했으면 제목 · 고정 · 처음 만든 때는 그대로) */
  function recordOf(state, id) {
    const result = latestResult(state)
    if (!result || !state.map) return null
    const before = archive.get(id)
    return toRecord({ id, result, map: state.map, title: before?.title, createdAt: before?.createdAt, pinned: before?.pinned })
  }

  function put(record) {
    const res = archive.put(record)
    if (!res.ok) notify('저장 공간이 꽉 찼어요. 보관함에서 오래된 아이디어를 지워 주세요.')
    return res.ok
  }

  /** 저장 버튼: 저장 안 했으면 저장, 했으면 보관함에서 뺀다. */
  function toggleSave() {
    const state = store.get()
    if (state.savedId) {
      archive.remove(state.savedId)
      store.set({ savedId: null })
      notify('보관함에서 뺐어요')
      return
    }
    const record = recordOf(state, newIdeaId())
    if (!record) return notify('저장할 아이디어가 아직 없어요')
    if (put(record)) {
      store.set({ savedId: record.id })
      notify('보관함에 저장했어요')
    }
  }

  /** 보관함에서 연다: 그 아이디어의 결과 카드 하나와 마인드맵을 띄운다. */
  function open(id) {
    const record = archive.get(id)
    if (!record) {
      notify('이 아이디어를 열지 못했어요')
      return false
    }
    const result = {
      id: 'm1',
      type: 'result',
      kind: record.kind,
      idea: { title: record.title, summary: record.summary, rootLabel: record.map.nodes.r.label },
      seed: null,
      meta: record.meta,
      source: record.source,
      old: false,
    }
    store.set({
      ...resetView,
      mode: null,
      draft: '',
      msgs: [result],
      seq: 1,
      map: { ...record.map, id: 'm1' },
      mapTitle: record.title,
      mapKind: record.kind,
      mapFresh: false,
      savedId: record.id,
      view: 'map',
    })
    return true
  }

  /** 공유 링크로 받은 마인드맵을 내 보관함에 담는다. */
  function adopt({ kind, title, summary, map }) {
    const id = newIdeaId()
    const result = { kind, idea: { title, summary }, source: null, meta: null }
    if (!put(toRecord({ id, result, map }))) return null
    return id
  }

  // 저장한 아이디어의 마인드맵이나 제목이 바뀌면 보관함도 고친다.
  let timer = 0
  store.subscribe((state, prev) => {
    if (!state.savedId || state.savedId !== prev.savedId && !prev.savedId) return
    if (state.map === prev.map && state.mapTitle === prev.mapTitle) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      const now = store.get()
      if (!now.savedId || !now.map) return
      const record = recordOf(now, now.savedId)
      if (record) put(record)
    }, SYNC_DELAY_MS)
  })

  return { archive, toggleSave, open, adopt }
}
