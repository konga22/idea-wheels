// 환경변수를 한곳에서 읽고 기본값을 정한다.
const PROVIDERS = ['anthropic', 'mock']

/**
 * @typedef {object} Config
 * @property {number} port
 * @property {boolean} isProd
 * @property {'anthropic' | 'mock'} aiProvider
 * @property {string} aiModel
 * @property {boolean} aiFallbackToMock
 * @property {number} aiDailyLimit
 * @property {string[]} warnings  시작할 때 콘솔에 띄울 안내
 */

/** @returns {Config} */
export function loadConfig(env = process.env) {
  const hasKey = Boolean(env.ANTHROPIC_API_KEY?.trim())
  const requested = env.AI_PROVIDER?.trim() ?? ''
  if (requested && !PROVIDERS.includes(requested)) {
    throw new Error(`AI_PROVIDER는 ${PROVIDERS.join(' | ')} 중 하나여야 해요. 지금 값: ${requested}`)
  }

  const warnings = []
  let aiProvider = requested || (hasKey ? 'anthropic' : 'mock')
  if (aiProvider === 'anthropic' && !hasKey) {
    warnings.push('ANTHROPIC_API_KEY가 없어서 예시 응답(mock)으로 시작해요.')
    aiProvider = 'mock'
  }

  return {
    port: toPositiveInt(env.PORT, 3000),
    isProd: env.NODE_ENV === 'production',
    aiProvider,
    aiModel: env.AI_MODEL?.trim() || 'claude-sonnet-5-5',
    aiFallbackToMock: env.AI_FALLBACK_TO_MOCK === 'true',
    aiDailyLimit: toPositiveInt(env.AI_DAILY_LIMIT, 500),
    warnings,
  }
}

function toPositiveInt(value, fallback) {
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) && n > 0 ? n : fallback
}
