// [팀 기능] 아이디어 보관함 (기술 스펙 4.1 IdeaRecord, 4.2 저장)
//   bb.v1.index       보관함 목록 [{ id, title, kind, updatedAt, pinned }] 최대 100개
//   bb.v1.idea.<id>   IdeaRecord 전체
// 저장소(storage)는 밖에서 넣는다. 브라우저는 core/storage.js, 테스트는 Map으로 만든 가짜를 쓴다.
// 읽을 때 형식이 틀린 항목은 건너뛰고 앱은 계속 돈다.

export const ARCHIVE_MAX = 100
export const MAP_NODE_MAX = 300
export const TITLE_MAX = 40
const SUMMARY_MAX = 120

const KINDS = new Set(['combo', 'random'])
const ID = /^i_[a-z0-9]{4,24}$/

const clipText = (text, max) => {
  const chars = [...String(text ?? '').trim().replace(/\s+/g, ' ')]
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : chars.join('')
}

export function newIdeaId(now = Date.now(), random = Math.random) {
  return `i_${now.toString(36)}${Math.floor(random() * 36 ** 4).toString(36).padStart(4, '0')}`
}

/**
 * 결과 카드와 지금 마인드맵으로 IdeaRecord를 만든다.
 * @param {{ id: string, result: any, map: any, title?: string, createdAt?: string, pinned?: boolean, now?: number }} input
 */
export function toRecord({ id, result, map, title, createdAt, pinned = false, now = Date.now() }) {
  const stamp = new Date(now).toISOString()
  return {
    id,
    v: 1,
    kind: result.kind,
    createdAt: createdAt ?? stamp,
    updatedAt: stamp,
    title: clipText(title ?? result.idea.title, TITLE_MAX),
    summary: clipText(result.idea.summary, SUMMARY_MAX),
    source: result.source ?? null,
    meta: result.meta ? { provider: result.meta.provider } : null,
    map,
    pinned,
  }
}

/** 마인드맵 모양이 맞는지 (보관함 · 공유 링크 · 지금 대화 복원에서 같이 쓴다) */
export function isValidMap(map) {
  if (!map || typeof map !== 'object' || map.rootId !== 'r' || !map.nodes?.r) return false
  if (!Array.isArray(map.order) || !Array.isArray(map.links)) return false
  if (map.order.length + 1 > MAP_NODE_MAX) return false
  return map.order.every((id) => {
    const node = map.nodes[id]
    return node && typeof node.label === 'string' && Number.isFinite(node.x) && Number.isFinite(node.y) && map.nodes[node.parentId]
  })
}

export function isValidRecord(record) {
  return Boolean(record)
    && record.v === 1
    && ID.test(record.id)
    && KINDS.has(record.kind)
    && typeof record.title === 'string'
    && isValidMap(record.map)
}

/** 고정한 것 먼저, 그다음 최근에 바꾼 것 먼저 */
const byPinThenRecent = (a, b) => Number(b.pinned) - Number(a.pinned) || String(b.updatedAt).localeCompare(String(a.updatedAt))
const squash = (text) => String(text).replace(/\s+/g, '').toLowerCase()

/**
 * @param {{ load: (key: string, fallback: any) => any, save: (key: string, value: any) => boolean, remove: (key: string) => void }} storage
 */
export function createArchive(storage) {
  const readIndex = () => {
    const index = storage.load('index', [])
    return Array.isArray(index) ? index.filter((e) => e && ID.test(e.id) && KINDS.has(e.kind)) : []
  }
  const entryOf = (r) => ({ id: r.id, title: r.title, kind: r.kind, updatedAt: r.updatedAt, pinned: Boolean(r.pinned) })

  return {
    /** 보관함 목록. query가 있으면 제목으로 찾는다. */
    list(query = '') {
      const q = squash(query)
      return readIndex().filter((e) => !q || squash(e.title).includes(q)).sort(byPinThenRecent)
    },

    /** @returns {any | null} 형식이 틀리면 null */
    get(id) {
      const record = storage.load(`idea.${id}`, null)
      return isValidRecord(record) ? record : null
    },

    /**
     * 저장하거나 고친다. 100개를 넘으면 고정하지 않은 가장 오래된 아이디어를 지운다.
     * @returns {{ ok: true, dropped: string[] } | { ok: false, code: 'STORAGE_FULL' }}
     */
    put(record) {
      if (!isValidRecord(record)) throw new Error('보관할 수 없는 아이디어 형식이에요.')
      if (!storage.save(`idea.${record.id}`, record)) return { ok: false, code: 'STORAGE_FULL' }
      let index = [entryOf(record), ...readIndex().filter((e) => e.id !== record.id)]
      const dropped = []
      while (index.length > ARCHIVE_MAX) {
        const oldest = index.filter((e) => !e.pinned && e.id !== record.id).sort(byPinThenRecent).at(-1)
        if (!oldest) break
        index = index.filter((e) => e.id !== oldest.id)
        storage.remove(`idea.${oldest.id}`)
        dropped.push(oldest.id)
      }
      if (!storage.save('index', index)) return { ok: false, code: 'STORAGE_FULL' }
      return { ok: true, dropped }
    },

    remove(id) {
      storage.remove(`idea.${id}`)
      storage.save('index', readIndex().filter((e) => e.id !== id))
    },

    /** 제목 바꾸기 · 고정은 목록과 본문을 같이 고친다. */
    update(id, patch) {
      const record = this.get(id)
      if (!record) return { ok: false, code: 'NOT_FOUND' }
      const next = { ...record, ...patch, title: clipText(patch.title ?? record.title, TITLE_MAX), updatedAt: patch.title ? new Date().toISOString() : record.updatedAt }
      return this.put(next)
    },
  }
}
