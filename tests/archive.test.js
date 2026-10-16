// 보관함 · 공유 링크 · 지금 대화 되살리기 · 발표 모드 자모 위치 (화면 없이)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createArchive, toRecord, isValidRecord, isValidMap, newIdeaId, ARCHIVE_MAX } from '../public/js/team/archive.js'
import { encodeShare, decodeShare, SHARE_PREFIX } from '../public/js/team/share.js'
import { reviveMessages, INTERRUPTED } from '../public/js/core/chatState.js'
import { createMap, addBridge, childrenOf } from '../public/js/team/mindmap/model.js'
import { locateJamo } from '../shared/mash.js'
import { createMockProvider } from '../server/ai/mock.js'

const mock = createMockProvider({ delayMs: [0, 0] })
const { data: combo } = await mock.generate('combo', { category: '음식 개발', words: ['레몬', '치즈', '꿀'] })
const { data: decoded } = await mock.generate('decode', { topic: '앱 만들기', mash: 'ㅋㅂㅣ;ㅏㅈㅣㄷㅗ.ㅇㅏㄹㅁㅎ' })

const result = { id: 'm3', type: 'result', kind: 'combo', ...combo, source: { categoryId: 'food', label: '음식 개발', known: true, words: ['레몬', '치즈', '꿀'] } }
const map = createMap(result)

/** Map으로 만든 가짜 저장소. failOn에 키를 넣으면 그 키는 저장에 실패한다 (용량 초과 흉내) */
function memoryStorage() {
  const data = new Map()
  const failOn = new Set()
  return {
    data,
    failOn,
    load: (key, fallback) => (data.has(key) ? structuredClone(data.get(key)) : fallback),
    save: (key, value) => {
      if (failOn.has(key) || failOn.has('*')) return false
      data.set(key, structuredClone(value))
      return true
    },
    remove: (key) => data.delete(key),
  }
}

const record = (id, extra = {}, now = Date.now()) => ({ ...toRecord({ id, result, map, now }), ...extra })

test('toRecord: 결과 카드와 마인드맵으로 IdeaRecord를 만든다', () => {
  const id = newIdeaId(Date.UTC(2026, 9, 17), () => 0.5)
  assert.match(id, /^i_[a-z0-9]+$/)
  const r = toRecord({ id, result, map, now: Date.UTC(2026, 9, 17) })
  assert.equal(r.v, 1)
  assert.equal(r.kind, 'combo')
  assert.equal(r.title, combo.idea.title)
  assert.equal(r.createdAt, '2026-10-17T00:00:00.000Z')
  assert.equal(r.pinned, false)
  assert.deepEqual(r.source.words, ['레몬', '치즈', '꿀'])
  assert.ok(isValidRecord(r))
  assert.equal(isValidRecord({ ...r, v: 2 }), false)
  assert.equal(isValidRecord({ ...r, id: 'nope' }), false)
  assert.equal(isValidMap({ ...map, order: [...map.order, 'ghost'] }), false, '없는 노드를 가리키면 틀린 마인드맵')
})

test('보관함: 저장 · 열기 · 고정 먼저 · 최근 먼저 · 찾기', () => {
  const archive = createArchive(memoryStorage())
  archive.put(record('i_aaaa', { title: '레몬 치즈 케이크', updatedAt: '2026-10-01T00:00:00.000Z' }))
  archive.put(record('i_bbbb', { title: '꿀 아이스크림', updatedAt: '2026-10-03T00:00:00.000Z' }))
  archive.put(record('i_cccc', { title: '치즈 라면', updatedAt: '2026-10-02T00:00:00.000Z', pinned: true }))
  assert.deepEqual(archive.list().map((e) => e.id), ['i_cccc', 'i_bbbb', 'i_aaaa'])
  assert.deepEqual(archive.list('치즈').map((e) => e.id), ['i_cccc', 'i_aaaa'])
  assert.deepEqual(archive.list(' 레몬치즈 ').map((e) => e.id), ['i_aaaa'], '띄어쓰기는 무시하고 찾는다')
  assert.equal(archive.get('i_bbbb').title, '꿀 아이스크림')
  assert.equal(archive.get('i_none'), null)
})

test('보관함: 이름 바꾸기 · 고정은 목록과 본문을 같이 고친다. 지우면 둘 다 없어진다', () => {
  const storage = memoryStorage()
  const archive = createArchive(storage)
  archive.put(record('i_aaaa'))
  archive.update('i_aaaa', { title: '새 이름' })
  archive.update('i_aaaa', { pinned: true })
  assert.equal(archive.get('i_aaaa').title, '새 이름')
  assert.deepEqual(archive.list().map((e) => [e.title, e.pinned]), [['새 이름', true]])
  archive.remove('i_aaaa')
  assert.equal(archive.list().length, 0)
  assert.equal(storage.data.has('idea.i_aaaa'), false)
})

test('보관함: 100개를 넘으면 고정하지 않은 가장 오래된 것부터 지운다', () => {
  const storage = memoryStorage()
  const archive = createArchive(storage)
  const day = (n) => new Date(Date.UTC(2026, 0, 1) + n * 3600_000).toISOString()
  archive.put(record('i_pin0', { updatedAt: day(0), pinned: true }))
  for (let i = 1; i < ARCHIVE_MAX; i++) archive.put(record(`i_k${String(i).padStart(3, '0')}`, { updatedAt: day(i) }))
  const res = archive.put(record('i_newest', { updatedAt: day(500) }))
  assert.deepEqual(res, { ok: true, dropped: ['i_k001'] })
  assert.equal(archive.list().length, ARCHIVE_MAX)
  assert.ok(archive.get('i_pin0'), '고정한 건 오래돼도 남는다')
  assert.equal(storage.data.has('idea.i_k001'), false)
})

test('보관함: 용량이 차면 STORAGE_FULL. 형식이 틀린 항목은 건너뛴다', () => {
  const storage = memoryStorage()
  const archive = createArchive(storage)
  storage.failOn.add('*')
  assert.deepEqual(archive.put(record('i_aaaa')), { ok: false, code: 'STORAGE_FULL' })
  storage.failOn.clear()
  storage.data.set('index', [{ id: 'i_aaaa', kind: 'combo', title: 'x' }, { id: 'bad', kind: 'combo' }, null])
  storage.data.set('idea.i_aaaa', { v: 99 })
  assert.deepEqual(archive.list().map((e) => e.id), ['i_aaaa'])
  assert.equal(archive.get('i_aaaa'), null, '본문 형식이 틀리면 열지 않는다')
})

test('공유 링크: 만들고 → 읽으면 같은 마인드맵 (잇기 노드 포함)', async () => {
  const first = childrenOf(map, 'r')[0]
  const second = childrenOf(map, 'r')[1]
  const { map: linked } = addBridge(map, first, second, { label: '레몬 치즈 케이크', summary: 's', icon: 'link' }, { x: 260.4, y: 270.6 })
  const { hash, tooLong } = await encodeShare({ kind: 'combo', title: '제목', summary: '요약', map: linked })
  assert.ok(hash.startsWith(SHARE_PREFIX))
  assert.equal(tooLong, false)
  assert.match(hash.slice(SHARE_PREFIX.length), /^[A-Za-z0-9_-]+$/, 'URL에 그대로 넣을 수 있는 글자만')

  const shared = await decodeShare(hash)
  assert.equal(shared.title, '제목')
  assert.equal(shared.map.order.length, linked.order.length)
  assert.deepEqual(visibleLabels(shared.map), visibleLabels(linked))
  assert.equal(shared.map.links.length, 1)
  assert.equal(shared.map.nodes[shared.map.links[0].bridgeId].label, '레몬 치즈 케이크')
  assert.equal(shared.map.nodes[shared.map.links[0].bridgeId].x, 260, '좌표는 정수로 줄인다')
})

const visibleLabels = (m) => [m.rootId, ...m.order].map((id) => m.nodes[id].label)

test('공유 링크: 잘리거나 고친 링크는 열지 않는다', async () => {
  const { hash } = await encodeShare({ kind: 'combo', title: '제목', summary: '', map })
  assert.equal(await decodeShare(hash.slice(0, hash.length - 10)), null, '잘린 링크')
  assert.equal(await decodeShare('#s=!!!'), null)
  assert.equal(await decodeShare('#x=abc'), null)
  assert.equal(await decodeShare(`${SHARE_PREFIX}${'A'.repeat(20000)}`), null, '너무 긴 링크')
  // 부모가 자기보다 뒤에 있는 노드(순환)를 넣은 데이터
  const bad = new TextEncoder().encode(JSON.stringify({ v: 1, k: 'combo', t: 't', s: '', n: [[-1, 'root', 'r', '', 0, 0, 1, '', ''], [2, 'plain', 'x', '', 0, 0, 1, '', '']], l: [] }))
  const zipped = new Uint8Array(await new Response(new Blob([bad]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
  const b64 = Buffer.from(zipped).toString('base64url')
  assert.equal(await decodeShare(SHARE_PREFIX + b64), null)
})

test('지금 대화 되살리기: 만드는 중이던 카드는 멈췄다고 바꾸고 잠긴 단어 카드는 연다', () => {
  const msgs = reviveMessages([
    { id: 'm1', type: 'words', words: ['a', 'b', 'c'], locked: true },
    { id: 'm2', type: 'think', words: ['a', 'b', 'c'], startedAt: 1 },
    { id: 'm3', type: 'decode', topic: 't', mash: 'ㅂㅣ', startedAt: 1, found: null, doneMs: null },
    { id: 'm4', type: 'decode', topic: 't', mash: 'ㅂㅣ', startedAt: 1, found: [], doneMs: 2000 },
    { nope: true },
  ])
  assert.deepEqual(msgs.map((m) => m.type), ['words', 'ai', 'ai', 'decode'])
  assert.equal(msgs[0].locked, false)
  assert.equal(msgs[1].text, INTERRUPTED)
  assert.deepEqual(reviveMessages('nope'), [])
})

test('발표 모드: 조각이 난타의 어느 글자인지 찾는다 (기호는 건너뛴다)', () => {
  assert.deepEqual(locateJamo('ㅋㅂㅣ;ㅏㅈㅣ.ㄷㅗ,ㅇㅏㄹ', 'ㅈㅣㄷㅗ'), [5, 6, 8, 9])
  assert.deepEqual(locateJamo('ㅋㅂㅣ;ㅏㅈㅣ', 'ㅂㅣ'), [1, 2])
  assert.equal(locateJamo('ㅋㅂㅣ', 'ㅎㅏ'), null)
  assert.equal(locateJamo('ㅋㅂㅣ', 'ㅂ'), null)
})

test('createMap: 조각 가지에 난타 대조 결과(verified)를 붙인다', () => {
  const fragments = decoded.fragments.map((f, i) => ({ ...f, verified: i !== 1 }))
  const m = createMap({ id: 'm9', kind: 'random', ...decoded, fragments })
  const frags = childrenOf(m, 'r').map((id) => m.nodes[id]).filter((n) => n.kind === 'frag')
  assert.deepEqual(frags.map((n) => n.verified), [true, false, true])
})
