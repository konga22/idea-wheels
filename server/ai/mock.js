import { AppError } from '../lib/errors.js'
import { MOCK_DECODES, decodeBucket, comboIdea, mockGrow, mockWild, mockBridge } from './mock-data.js'

/**
 * 예시 응답 provider. 실제 AI처럼 0.8~1.5초 기다린 뒤 미리 써 둔 답을 돌려준다.
 * @param {{ delayMs?: [number, number], random?: () => number }} [options]
 * @returns {import('./provider.js').AIProvider}
 */
export function createMockProvider({ delayMs = [800, 1500], random = Math.random } = {}) {
  const turns = { program: 0, food: 0, contest: 0 }

  function build(task, input) {
    if (task === 'combo') return comboIdea(input.category, input.words)
    if (task === 'decode') {
      const bucket = decodeBucket(input.topic)
      const list = MOCK_DECODES[bucket]
      const pick = list[turns[bucket] % list.length]
      turns[bucket] += 1
      return structuredClone(pick)
    }
    if (task === 'grow') return mockGrow(input)
    if (task === 'wild') return mockWild(input, random)
    if (task === 'bridge') return mockBridge(input)
    throw new AppError('INTERNAL', { message: `예시 응답에 아직 없는 작업이에요: ${task}` })
  }

  return {
    name: 'mock',
    model: 'mock',
    async generate(task, input, { signal } = {}) {
      const started = Date.now()
      const [min, max] = delayMs
      await sleep(min + random() * (max - min), signal)
      const data = build(task, input)
      return {
        data,
        meta: { provider: 'mock', model: 'mock', promptVersion: `mock-${task}@1`, latencyMs: Date.now() - started, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 },
      }
    },
  }
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(signal.reason)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}
