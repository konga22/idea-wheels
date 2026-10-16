// 채팅 메시지 목록을 바꾸는 순수 함수. 화면(DOM)을 모르므로 node:test로 바로 검사한다.
// 메시지는 { id, type, ... } 객체다. 바꿀 때는 늘 새 객체를 만든다. (화면은 객체가 바뀐 메시지만 다시 그린다)
//
// type 목록
//   user   { text }                       사용자가 보낸 말
//   ai     { text }                       AI 안내 문구
//   error  { text, flow, retry }          실패 안내 + 다시 시도
//   result { kind, idea, seed, meta, source, old }  아이디어 결과 카드 (old: 더 새 결과가 있음)
//   cats   { text, options, picked }      [메인] 분야 고르기
//   words  { categoryId, label, known, words, locked }  [메인] 뽑은 단어 3개
//   think  { words, startedAt }           [메인] 세 단어를 섞는 중
//   topics { text, options }              [팀] 주제 고르기
//   decode { topic, mash, startedAt, found, doneMs }  [팀] 리트리버 로딩 → 찾은 조각

/**
 * 메시지를 끝에 붙인다. id는 m1, m2 … 순서로 붙는다.
 * @returns {{ msgs: object[], seq: number }} store.set에 넘길 조각
 */
export function addMessages(state, ...msgs) {
  const added = msgs.map((msg, i) => ({ id: `m${state.seq + i + 1}`, ...msg }))
  return { msgs: [...state.msgs, ...added], seq: state.seq + msgs.length }
}

/** id가 같은 메시지의 값 일부를 바꾼다. */
export function patchMessage(state, id, patch) {
  return { msgs: state.msgs.map((msg) => (msg.id === id ? { ...msg, ...patch } : msg)) }
}

/** id가 같은 메시지를 다른 메시지로 바꾼다. 자리와 id는 그대로다. */
export function replaceMessage(state, id, msg) {
  return { msgs: state.msgs.map((old) => (old.id === id ? { ...msg, id } : old)) }
}

export function removeMessage(state, id) {
  return { msgs: state.msgs.filter((msg) => msg.id !== id) }
}

/** 결과 카드를 붙인다. 앞서 나온 결과 카드는 old가 되어 버튼을 숨긴다. */
export function addResult(state, result) {
  const aged = { ...state, msgs: state.msgs.map((msg) => (msg.type === 'result' && !msg.old ? { ...msg, old: true } : msg)) }
  return addMessages(aged, { type: 'result', old: false, ...result })
}

export function findMessage(state, id) {
  return state.msgs.find((msg) => msg.id === id) ?? null
}

export function lastMessage(state) {
  return state.msgs.at(-1) ?? null
}

/** 여러 조각을 차례로 적용한다. 앞 조각을 반영한 state로 다음 조각을 만든다. */
export function pipe(state, ...steps) {
  let next = state
  for (const step of steps) next = { ...next, ...step(next) }
  return next
}

export const INTERRUPTED = '새로고침해서 만들기가 멈췄어요. 다시 해 볼까요?'

/**
 * 저장해 둔 대화를 다시 열 때 쓴다. 만드는 중이던 카드(섞는 중 · 리트리버 로딩)는 멈췄다는 안내로 바꾸고,
 * 그 창조에 잠겼던 단어 카드는 다시 연다. 모양이 틀린 메시지는 버린다.
 * @param {any[]} msgs
 */
export function reviveMessages(msgs) {
  if (!Array.isArray(msgs)) return []
  const out = []
  for (const msg of msgs) {
    if (!msg || typeof msg.id !== 'string' || typeof msg.type !== 'string') continue
    const unfinished = msg.type === 'think' || (msg.type === 'decode' && msg.doneMs == null)
    if (!unfinished) {
      out.push(msg)
      continue
    }
    if (msg.type === 'think') {
      const words = out.findLastIndex((m) => m.type === 'words' && m.locked)
      if (words >= 0) out[words] = { ...out[words], locked: false }
    }
    out.push({ id: msg.id, type: 'ai', text: INTERRUPTED })
  }
  return out
}
