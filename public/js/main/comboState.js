// [메인 기능] 단어 조합 흐름의 상태 바꾸기. 순수 함수라서 node:test로 검사한다.
// 각 함수는 store.set에 넘길 조각(또는 새 state)을 돌려준다. 바꿀 수 없는 상황이면 null을 돌려준다.
import {
  addMessages, patchMessage, replaceMessage, removeMessage, addResult, findMessage, lastMessage, pipe,
} from '../core/chatState.js'

export const ASK_CATEGORY = '어떤 분야에서 단어를 뽑아 볼까요?'
export const STOPPED = '만들기를 멈췄어요. 다시 해 볼까요?'

/**
 * 단어 조합 모드를 고른다. 방금 물어본 분야 질문이 아직 답을 기다리면 다시 묻지 않는다.
 * @param {object} state
 * @param {{ id: string, name: string }[]} options 분야 목록
 */
export function openCategories(state, options) {
  if (state.busy) return null
  const last = lastMessage(state)
  if (last?.type === 'cats' && !last.picked) return { mode: 'combo' }
  return { mode: 'combo', ...addMessages(state, { type: 'cats', text: ASK_CATEGORY, options, picked: null }) }
}

/**
 * 분야 칩을 눌렀다: 칩에 체크 → 사용자 말풍선 → 단어 카드
 * @param {{ id: string, name: string }} category
 * @param {string[]} words 뽑은 단어 3개
 */
export function pickCategory(state, msgId, category, words) {
  const msg = findMessage(state, msgId)
  if (state.busy || msg?.type !== 'cats' || msg.picked) return null
  const picked = { ...state, ...patchMessage(state, msgId, { picked: category.id }) }
  return addMessages(picked,
    { type: 'user', text: category.name },
    wordsMessage(category.id, category.name, true, words),
  )
}

/**
 * 입력창에 분야를 직접 적었다. 아는 분야면 그 풀에서, 모르는 분야면 전체에서 뽑는다.
 * @param {string} text 사용자가 적은 글
 * @param {{ id: string, name: string } | null} category text와 맞는 분야
 */
export function typedCategory(state, text, category, words) {
  if (state.busy) return null
  return {
    mode: 'combo',
    ...addMessages(state,
      { type: 'user', text },
      category ? wordsMessage(category.id, category.name, true, words) : wordsMessage(null, text, false, words),
    ),
  }
}

/** 다시 뽑기: 같은 카드의 단어만 바꾼다. 창조 중(locked)이면 바꾸지 않는다. */
export function rerollWords(state, msgId, words) {
  const msg = findMessage(state, msgId)
  if (state.busy || msg?.type !== 'words' || msg.locked) return null
  return patchMessage(state, msgId, { words })
}

/** 결과 카드의 '단어 다시 뽑기': 같은 분야로 새 단어 카드를 붙인다. */
export function drawAgain(state, source, words) {
  if (state.busy) return null
  return { mode: 'combo', ...addMessages(state, wordsMessage(source.categoryId, source.label, source.known, words)) }
}

/** 창조 시작: 단어 카드를 잠그고 '섞는 중' 카드를 붙인다. */
export function startCreate(state, wordsId, now = Date.now()) {
  const msg = findMessage(state, wordsId)
  if (state.busy || msg?.type !== 'words' || msg.locked) return null
  return pipe(state,
    (s) => patchMessage(s, wordsId, { locked: true }),
    (s) => addMessages(s, { type: 'think', words: msg.words, startedAt: now }),
  )
}

/**
 * 창조 성공: '섞는 중' 카드를 지우고 결과 카드를 붙인다. 단어 카드는 잠긴 채로 둔다.
 * @param {{ idea: object, seed: object, meta: object }} data 서버 응답
 */
export function finishCreate(state, thinkId, wordsId, data) {
  const words = findMessage(state, wordsId)
  if (!findMessage(state, thinkId) || !words) return null
  const source = { categoryId: words.categoryId, label: words.label, known: words.known, words: words.words }
  return pipe(state,
    (s) => removeMessage(s, thinkId),
    (s) => addResult(s, { kind: 'combo', idea: data.idea, seed: data.seed, meta: data.meta, source }),
  )
}

/** 창조 실패: '섞는 중' 자리에 안내를 띄우고 단어 카드를 다시 연다. */
export function failCreate(state, thinkId, wordsId, error) {
  if (!findMessage(state, thinkId)) return null
  return pipe(state,
    (s) => replaceMessage(s, thinkId, {
      type: 'error',
      text: error?.message || '잠깐 문제가 생겼어요. 다시 시도해 주세요.',
      flow: 'combo',
      retryable: Boolean(error?.retryable),
      retry: { wordsId },
    }),
    (s) => patchMessage(s, wordsId, { locked: false }),
  )
}

/** 멈추기: '섞는 중' 자리에 멈췄다고 알리고 단어 카드를 다시 연다. */
export function stopCreate(state, thinkId, wordsId) {
  if (!findMessage(state, thinkId)) return null
  return pipe(state,
    (s) => replaceMessage(s, thinkId, { type: 'ai', text: STOPPED }),
    (s) => patchMessage(s, wordsId, { locked: false }),
  )
}

function wordsMessage(categoryId, label, known, words) {
  return { type: 'words', categoryId, label, known, words, locked: false }
}

/** 단어 카드 위 안내 문구 */
export function wordsIntro(msg) {
  return msg.known
    ? `${msg.label}에서 단어 3개를 뽑았어요.`
    : `‘${msg.label}’ 단어 풀은 아직 없어서 전체에서 3개를 뽑았어요.`
}
