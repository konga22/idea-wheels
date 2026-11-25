// [팀 기능] 랜덤 아이디어(난반사 랜덤) 흐름
// 사용자에게는 "주제 입력 → 리트리버 로딩 → 결과"로만 보인다.
// 안에서는 브라우저가 무작위 난타를 만들고 → AI가 암호해독가처럼 조각을 읽어 → 주제에 맞춰 아이디어로 엮는다.
import { findMessage, removeMessage } from '../core/chatState.js'
import { apiPost } from '../core/api.js'
import { wait } from '../core/aiGate.js'
import { makeMash } from '../../shared/mash.js'
import {
  openTopics, startDecode, remash, revealFragments, finishDecode, failDecode, stopDecode,
} from './randomState.js'
import { createRandomViews } from './randomView.js'

const MIN_TYPING_MS = 1200 // AI가 빨리 답해도 리트리버는 이만큼은 보여 준다. (기술 스펙 8.3)
const REVEAL_MS = 1400 // 찾은 조각 3개가 차례로 나타나는 시간
// 서버는 해독을 25초씩 최대 두 번 기다린다 (server/ai/anthropic.js). 브라우저는 그보다 조금 더 기다린다.
const DECODE_TIMEOUT_MS = 55_000

/**
 * @param {ReturnType<typeof import('../core/store.js').createStore>} store
 * @param {{
 *   gate: ReturnType<typeof import('../core/aiGate.js').createAiGate>,
 *   topicMash?: (topic: string) => string | null,  발표 페이지가 녹화 때와 같은 난타를 내놓는다 (js/demo/)
 * }} deps
 */
export function createRandomFlow(store, { gate, topicMash = () => null }) {
  function apply(patch) {
    if (patch) store.set(patch)
  }

  /** 랜덤 아이디어 모드 시작: 주제를 묻는다. */
  function start() {
    apply(openTopics(store.get()))
  }

  /** @param {string} topic */
  async function submitTopic(topic) {
    const next = startDecode(store.get(), topic, topicMash(topic) ?? makeMash())
    if (!next) return
    const decodeId = next.msgs.at(-1).id

    const res = await gate.run(next, async (signal) => {
      const started = Date.now()
      const data = await requestDecode(topic, decodeId, signal)
      await wait(MIN_TYPING_MS - (Date.now() - started), signal)
      signal.throwIfAborted()
      apply(revealFragments(store.get(), decodeId, data.fragments))
      await wait(REVEAL_MS, signal)
      signal.throwIfAborted()
      return data
    })

    const now = store.get()
    if (res.status === 'ok') apply(finishDecode(now, decodeId, res.value))
    else if (res.status === 'error') apply(failDecode(now, decodeId, res.error))
    else if (res.status === 'stopped') apply(stopDecode(now, decodeId))
  }

  /** 서버가 난타를 못 읽으면(MASH_INVALID) 새 난타로 한 번만 다시 보낸다. (기술 스펙 7) */
  async function requestDecode(topic, decodeId, signal) {
    const { mash } = findMessage(store.get(), decodeId)
    try {
      return await apiPost('/ideas/random', { topic, mash }, { signal, timeoutMs: DECODE_TIMEOUT_MS })
    } catch (err) {
      if (err?.code !== 'MASH_INVALID') throw err
      const fresh = makeMash()
      apply(remash(store.get(), decodeId, fresh))
      return apiPost('/ideas/random', { topic, mash: fresh }, { signal, timeoutMs: DECODE_TIMEOUT_MS })
    }
  }

  /** 결과 카드의 '다시 해석하기': 같은 주제로 새 난타를 보낸다. */
  function again(resultMsg) {
    submitTopic(resultMsg.source.topic)
  }

  /** 실패 안내의 '다시 시도' */
  function retry(errorMsg) {
    if (store.get().busy) return
    store.set(removeMessage(store.get(), errorMsg.id))
    submitTopic(errorMsg.retry.topic)
  }

  return { start, submitTopic, again, retry, renderers: createRandomViews({ submitTopic }) }
}
