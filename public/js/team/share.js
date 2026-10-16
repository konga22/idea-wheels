// [팀 기능] 보기 전용 공유 링크 (기술 스펙 8.3)
// 마인드맵을 서버에 올리지 않고 주소 뒤 #s= 에 담는다: base64url(deflate-raw(JSON))
// 받는 쪽은 형식을 검사한 뒤에만 보기 전용으로 연다. 링크가 8KB를 넘으면 링크 대신 PNG를 권한다.
import { isValidMap, MAP_NODE_MAX } from './archive.js'

export const SHARE_PREFIX = '#s='
export const SHARE_MAX_BYTES = 8 * 1024

const KINDS = new Set(['combo', 'random'])
const NODE_KINDS = new Set(['root', 'frag', 'word', 'aspect', 'plain', 'mine', 'bridge'])
const text = (v, max) => (typeof v === 'string' ? [...v].slice(0, max).join('') : '')

/** 링크에 담을 만큼만 줄인다. 좌표는 정수로, 만든 사람(by) 같은 건 뺀다. */
function pack({ kind, title, summary, map }) {
  const ids = [map.rootId, ...map.order]
  const index = new Map(ids.map((id, i) => [id, i]))
  return {
    v: 1,
    k: kind,
    t: title,
    s: summary,
    n: ids.map((id) => {
      const n = map.nodes[id]
      return [index.get(n.parentId) ?? -1, n.kind, n.label, n.icon ?? '', Math.round(n.x), Math.round(n.y), n.open ? 1 : 0, n.jamo ?? '', n.sub ?? '']
    }),
    l: map.links.map((l) => [index.get(l.bridgeId), index.get(l.a), index.get(l.b)]),
  }
}

/** 받은 데이터를 마인드맵으로 되돌린다. 조금이라도 이상하면 null. */
function unpack(data) {
  if (!data || data.v !== 1 || !KINDS.has(data.k) || !Array.isArray(data.n) || !Array.isArray(data.l)) return null
  if (data.n.length === 0 || data.n.length > MAP_NODE_MAX) return null
  const ids = data.n.map((_, i) => (i === 0 ? 'r' : `n${i}`))
  const map = { id: 'shared', rootId: 'r', nodes: {}, order: ids.slice(1), links: [], seq: data.n.length - 1, kind: data.k }
  for (const [i, row] of data.n.entries()) {
    if (!Array.isArray(row)) return null
    const [parent, kind, label, iconName, x, y, open, jamo, sub] = row
    if (i === 0 ? parent !== -1 || kind !== 'root' : !Number.isInteger(parent) || parent < 0 || parent >= i || !NODE_KINDS.has(kind) || kind === 'root') return null
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    map.nodes[ids[i]] = {
      id: ids[i],
      parentId: i === 0 ? null : ids[parent],
      kind,
      label: text(label, 40),
      icon: text(iconName, 24) || 'bulb',
      x,
      y,
      open: open !== 0,
      by: 'ai',
      ...(jamo ? { jamo: text(jamo, 8) } : {}),
      ...(sub ? { sub: text(sub, 30) } : {}),
    }
  }
  for (const link of data.l) {
    if (!Array.isArray(link) || !link.every((i) => Number.isInteger(i) && i > 0 && i < ids.length)) return null
    map.links.push({ bridgeId: ids[link[0]], a: ids[link[1]], b: ids[link[2]] })
  }
  if (!isValidMap(map)) return null
  return { kind: data.k, title: text(data.t, 40), summary: text(data.s, 120), map }
}

async function pipeThrough(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream))
  return new Uint8Array(await res.arrayBuffer())
}

function toBase64Url(bytes) {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

/**
 * 공유 조각(#s=…)을 만든다.
 * @returns {Promise<{ hash: string, tooLong: boolean }>}
 */
export async function encodeShare(idea) {
  const json = new TextEncoder().encode(JSON.stringify(pack(idea)))
  const hash = SHARE_PREFIX + toBase64Url(await pipeThrough(json, new CompressionStream('deflate-raw')))
  return { hash, tooLong: hash.length > SHARE_MAX_BYTES }
}

/**
 * 주소의 #s=… 를 읽는다. 공유 링크가 아니거나 형식이 틀리면 null.
 * @returns {Promise<{ kind: string, title: string, summary: string, map: any } | null>}
 */
export async function decodeShare(hash) {
  if (typeof hash !== 'string' || !hash.startsWith(SHARE_PREFIX) || hash.length > SHARE_MAX_BYTES * 2) return null
  try {
    const bytes = await pipeThrough(fromBase64Url(hash.slice(SHARE_PREFIX.length)), new DecompressionStream('deflate-raw'))
    if (bytes.length > 512 * 1024) return null
    return unpack(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return null
  }
}
