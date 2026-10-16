import { createMockProvider } from './mock.js'
import { createAnthropicProvider } from './anthropic.js'

/**
 * 라우트는 이 인터페이스만 안다. 어느 회사 AI인지는 provider가 숨긴다. (기술 스펙 6.1)
 *
 * @typedef {'combo' | 'decode' | 'grow' | 'wild' | 'bridge' | 'ask'} TaskName
 *
 * @typedef {object} AIMeta
 * @property {'anthropic' | 'mock'} provider
 * @property {string} model
 * @property {string} promptVersion
 * @property {number} latencyMs
 * @property {number} inputTokens
 * @property {number} outputTokens
 * @property {number} cacheReadTokens
 * @property {number} cacheWriteTokens
 *
 * @typedef {object} AIProvider
 * @property {'anthropic' | 'mock'} name
 * @property {string} model
 * @property {(task: TaskName, input: object, opts?: { signal?: AbortSignal }) => Promise<{ data: any, meta: AIMeta }>} generate
 */

// 발표장 인터넷이 끊겼을 때 예시 응답으로 대신 답할 에러 (AI_FALLBACK_TO_MOCK=true일 때만)
const FALLBACK_CODES = new Set(['AI_UNAVAILABLE', 'AI_TIMEOUT'])

/**
 * @param {import('../config.js').Config} config
 * @returns {AIProvider}
 */
export function createProvider(config, { log = console } = {}) {
  if (config.aiProvider !== 'anthropic') return createMockProvider()
  const claude = createAnthropicProvider({ model: config.aiModel, log })
  return config.aiFallbackToMock ? withMockFallback(claude, createMockProvider(), log) : claude
}

/**
 * @param {AIProvider} primary
 * @param {AIProvider} backup
 * @returns {AIProvider}
 */
export function withMockFallback(primary, backup, log = console) {
  return {
    name: primary.name,
    model: primary.model,
    async generate(task, input, opts = {}) {
      try {
        return await primary.generate(task, input, opts)
      } catch (err) {
        if (!FALLBACK_CODES.has(err?.code) || opts.signal?.aborted) throw err
        log.warn(`[ai] ${task}: ${err.code} → 예시 응답으로 대신 답해요`)
        return backup.generate(task, input, opts)
      }
    },
  }
}
