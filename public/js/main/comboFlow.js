// [메인 기능] 단어 조합 흐름: 분야 고르기 → 단어 3개 뽑기 → 다시 뽑기 → 창조(AI) → 결과 카드
import { findMessage, removeMessage } from '../core/chatState.js'
import { apiPost } from '../core/api.js'
import { drawWords } from './wordDraw.js'
import { loadWordBook } from './categories.js'
import {
  openCategories, pickCategory, typedCategory, rerollWords, drawAgain,
  startCreate, finishCreate, failCreate, stopCreate,
} from './comboState.js'
import { createComboViews } from './comboView.js'

/**
 * @param {ReturnType<typeof import('../core/store.js').createStore>} store
 * @param {{ gate: ReturnType<typeof import('../core/aiGate.js').createAiGate>, notify: (message: string) => void }} deps
 */
export function createComboFlow(store, { gate, notify }) {
  /** @type {ReturnType<typeof import('./categories.js').createWordBook> | null} */
  let book = null

  async function wordBook() {
    try {
      book ??= await loadWordBook()
      return book
    } catch {
      notify('단어 목록을 불러오지 못했어요. 새로고침해 주세요.')
      return null
    }
  }

  function apply(patch) {
    if (patch) store.set(patch)
  }

  /** 단어 조합 모드 시작: 분야를 묻는다. */
  async function start() {
    const b = await wordBook()
    if (b) apply(openCategories(store.get(), b.categories))
  }

  /** 입력창에 적은 분야로 바로 뽑는다. */
  async function submitText(text) {
    const b = await wordBook()
    if (!b) return
    const category = b.match(text)
    apply(typedCategory(store.get(), text, category, drawWords(b.pool(category?.id ?? null))))
  }

  /** 창조: 단어 3개를 서버로 보내 아이디어를 받는다. */
  async function create(wordsId) {
    const state = store.get()
    const next = startCreate(state, wordsId)
    if (!next) return
    const thinkId = next.msgs.at(-1).id
    const words = findMessage(state, wordsId)

    const res = await gate.run(next, (signal) =>
      apiPost('/ideas/combo', { category: words.label, words: words.words }, { signal }))

    const now = store.get()
    if (res.status === 'ok') apply(finishCreate(now, thinkId, wordsId, res.value))
    else if (res.status === 'error') apply(failCreate(now, thinkId, wordsId, res.error))
    else if (res.status === 'stopped') apply(stopCreate(now, thinkId, wordsId))
  }

  /** 결과 카드의 '단어 다시 뽑기' */
  async function again(resultMsg) {
    const b = await wordBook()
    const source = resultMsg.source
    if (b) apply(drawAgain(store.get(), source, drawWords(b.pool(source.categoryId), 3, { avoid: source.words })))
  }

  /** 실패 안내의 '다시 시도' */
  function retry(errorMsg) {
    if (store.get().busy) return
    store.set(removeMessage(store.get(), errorMsg.id))
    create(errorMsg.retry.wordsId)
  }

  const actions = {
    pickCategory(msgId, category) {
      if (book) apply(pickCategory(store.get(), msgId, category, drawWords(book.pool(category.id))))
    },

    /**
     * 다시 뽑기. 방금 단어는 피해서 뽑는다.
     * 버튼을 누른 때부터 화면에 반영될 때까지 걸린 시간을 'bb:reroll'로 남긴다. (목표 0.5초 이하)
     * 개발자 도구에서 performance.getEntriesByName('bb:reroll')로 본다.
     */
    reroll(msgId, startedAt = performance.now()) {
      const msg = findMessage(store.get(), msgId)
      if (!book || !msg) return
      apply(rerollWords(store.get(), msgId, drawWords(book.pool(msg.categoryId), 3, { avoid: msg.words })))
      requestAnimationFrame(() => {
        performance.measure('bb:reroll', { start: startedAt, end: performance.now() })
      })
    },

    create,
  }

  return { start, submitText, again, retry, renderers: createComboViews(actions) }
}
