// [팀 기능] 랜덤 아이디어 흐름의 상태 바꾸기. 순수 함수라서 node:test로 검사한다.
import {
  addMessages, patchMessage, replaceMessage, addResult, findMessage, lastMessage, pipe,
} from '../core/chatState.js'

export const ASK_TOPIC = '주제를 알려 주세요. 엉뚱하게 해석해 볼게요.'
export const TOPIC_EXAMPLES = ['프로그램 개발', '음식 개발', '공모전 주제']
export const STOPPED = '만들기를 멈췄어요. 다시 해 볼까요?'

/** 랜덤 아이디어 모드 시작: 주제를 묻는다. 방금 물어봤으면 다시 묻지 않는다. */
export function openTopics(state) {
  if (state.busy) return null
  if (lastMessage(state)?.type === 'topics') return { mode: 'random' }
  return { mode: 'random', ...addMessages(state, { type: 'topics', text: ASK_TOPIC, options: TOPIC_EXAMPLES }) }
}

/** 주제를 받았다: 사용자 말풍선 → 리트리버 로딩 카드 */
export function startDecode(state, topic, mash, now = Date.now()) {
  if (state.busy) return null
  return {
    mode: 'random',
    ...addMessages(state,
      { type: 'user', text: topic },
      { type: 'decode', topic, mash, startedAt: now, found: null, doneMs: null },
    ),
  }
}

/** 난타를 새로 만들어 다시 보냈다 (MASH_INVALID) */
export function remash(state, decodeId, mash) {
  if (!findMessage(state, decodeId)) return null
  return patchMessage(state, decodeId, { mash })
}

/** AI가 찾은 조각을 로딩 카드에 띄운다. (3/3 단계) */
export function revealFragments(state, decodeId, fragments) {
  if (!findMessage(state, decodeId)) return null
  return patchMessage(state, decodeId, { found: fragments })
}

/**
 * 끝: 로딩 카드를 '찾은 조각' 요약으로 접고 결과 카드를 붙인다.
 * @param {{ fragments: object[], idea: object, seed: object, meta: object }} data 서버 응답
 */
export function finishDecode(state, decodeId, data, now = Date.now()) {
  const msg = findMessage(state, decodeId)
  if (!msg) return null
  return pipe(state,
    (s) => patchMessage(s, decodeId, { found: data.fragments, doneMs: now - msg.startedAt }),
    (s) => addResult(s, {
      kind: 'random',
      idea: data.idea,
      seed: data.seed,
      meta: data.meta,
      source: { topic: msg.topic, mash: msg.mash, fragments: data.fragments },
    }),
  )
}

export function failDecode(state, decodeId, error) {
  const msg = findMessage(state, decodeId)
  if (!msg) return null
  return replaceMessage(state, decodeId, {
    type: 'error',
    text: error?.message || '잠깐 문제가 생겼어요. 다시 시도해 주세요.',
    flow: 'random',
    retryable: Boolean(error?.retryable),
    retry: { topic: msg.topic },
  })
}

export function stopDecode(state, decodeId) {
  if (!findMessage(state, decodeId)) return null
  return replaceMessage(state, decodeId, { type: 'ai', text: STOPPED })
}
