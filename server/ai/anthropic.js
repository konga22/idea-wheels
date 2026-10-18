// Claude provider. API 키는 SDK가 ANTHROPIC_API_KEY 환경변수에서 읽는다. (기술 스펙 6.3)
//
// messages.parse() 대신 create() + 직접 검사를 쓴다. parse()는 글 블록을 바로 JSON으로 읽어서,
// 거절(refusal) 응답이면 stop_reason을 보기 전에 에러가 나기 때문이다.
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { AppError } from '../lib/errors.js'
import { PROMPTS } from './prompts/index.js'

const MAX_ATTEMPTS = 2 // AI_BAD_OUTPUT이면 한 번만 다시 묻는다. (기술 스펙 6.5)
// 출력 상한. 실제 출력은 창조 ~400, 가지 넓히기 ~100~400토큰이고, 해독은 난타에서 실제 낱말을 찾느라
// 생각을 길게 해서 ~1,300~1,800토큰이다 (scripts/results/, 2026-10-18 Render 로그).
// "아주 길게 써" 같은 프롬프트 인젝션이 비용을 부풀리지 못하게 작업마다 넉넉한 만큼만 연다. 여기서 끊기면 다시 묻지 않는다.
export const MAX_OUTPUT_TOKENS = 2500
export const TASK_MAX_OUTPUT_TOKENS = { decode: 4000 }
export const maxOutputTokens = (task) => TASK_MAX_OUTPUT_TOKENS[task] ?? MAX_OUTPUT_TOKENS
// 작업마다 더 기다려야 하는 시간. 해독(decode)은 조각 3개를 찾고 엮느라 10~14초 걸려서
// 기본 15초로는 가끔 끊긴다 (scripts/results/). 측정처럼 더 길게 주면 그쪽을 쓴다.
export const SLOW_TASK_TIMEOUT_MS = { decode: 25_000 }

/**
 * @param {{
 *   model: string,
 *   timeoutMs?: number,   한 번 부를 때 기다리는 시간 (해독은 SLOW_TASK_TIMEOUT_MS만큼은 기다린다)
 *   maxRetries?: number,  시간 초과 · 429 · 5xx일 때 SDK가 다시 부르는 횟수
 *   client?: Pick<Anthropic, 'messages'>,  테스트에서 가짜 클라이언트를 넣는다.
 *   log?: Pick<Console, 'warn'>,
 * }} options
 * @returns {import('./provider.js').AIProvider}
 */
export function createAnthropicProvider({
  model,
  timeoutMs = 15_000,
  maxRetries = 1,
  client = new Anthropic({ timeout: timeoutMs, maxRetries }),
  log = console,
}) {
  const formats = new Map()
  const formatFor = (task, schema) => {
    if (!formats.has(task)) formats.set(task, zodOutputFormat(schema))
    return formats.get(task)
  }

  async function ask(task, prompt, input, signal) {
    const format = formatFor(task, prompt.schema)
    let res
    try {
      res = await client.messages.create({
        model,
        max_tokens: maxOutputTokens(task),
        // 캐시는 고정된 시스템 프롬프트에만 건다. 요청마다 바뀌는 사용자 입력까지 캐시에 쓰면
        // 매번 쓰기 비용(1.25배)만 내고 다시 읽지 못한다.
        system: [{ type: 'text', text: prompt.system, cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: prompt.user(input) }],
        // effort low: 짧은 JSON이라 깊게 생각할 필요가 없다. thinking은 보내지 않는다(Opus 5.5는 끌 수 없다).
        output_config: { effort: 'low', format },
      }, { signal, timeout: Math.max(timeoutMs, SLOW_TASK_TIMEOUT_MS[task] ?? 0) })
    } catch (err) {
      throw fromSdkError(err, task, log)
    }

    const usage = res.usage ?? {}
    const tokens = {
      in: usage.input_tokens ?? 0,
      out: usage.output_tokens ?? 0,
      cache: usage.cache_read_input_tokens ?? 0,
      cacheWrite: usage.cache_creation_input_tokens ?? 0,
    }
    if (res.stop_reason === 'refusal') throw Object.assign(new AppError('AI_REFUSED'), { tokens })

    // 상한에서 끊긴 답은 다시 물어도 또 끊길 가능성이 크고, 비용만 두 배가 된다.
    if (res.stop_reason === 'max_tokens') {
      log.warn(`[ai] ${task}: 출력이 ${maxOutputTokens(task)}토큰에서 끊겨서 다시 묻지 않아요`)
      throw Object.assign(new AppError('AI_BAD_OUTPUT'), { tokens, retry: false })
    }
    const text = res.content.find((block) => block.type === 'text')?.text
    if (!text) throw Object.assign(new AppError('AI_BAD_OUTPUT'), { tokens })
    try {
      return { output: format.parse(text), tokens }
    } catch (err) {
      throw Object.assign(new AppError('AI_BAD_OUTPUT', { cause: err }), { tokens })
    }
  }

  return {
    name: 'anthropic',
    model,
    async generate(task, input, { signal } = {}) {
      const prompt = PROMPTS[task]
      if (!prompt) throw new AppError('INTERNAL', { message: `프롬프트가 없는 작업이에요: ${task}` })

      const started = Date.now()
      const total = { in: 0, out: 0, cache: 0, cacheWrite: 0 }
      const add = (tokens) => {
        if (!tokens) return
        for (const key of Object.keys(total)) total[key] += tokens[key]
      }

      for (let attempt = 1; ; attempt++) {
        try {
          const { output, tokens } = await ask(task, prompt, input, signal)
          add(tokens)
          const data = prompt.toResponse(output, input)
          return {
            data,
            meta: {
              provider: 'anthropic',
              model,
              promptVersion: prompt.version,
              latencyMs: Date.now() - started,
              inputTokens: total.in,
              outputTokens: total.out,
              cacheReadTokens: total.cache,
              cacheWriteTokens: total.cacheWrite,
              attempts: attempt,
            },
          }
        } catch (err) {
          add(err.tokens)
          if (err.code === 'AI_BAD_OUTPUT' && err.retry !== false && attempt < MAX_ATTEMPTS && !signal?.aborted) {
            log.warn(`[ai] ${task}: 출력 형식이 맞지 않아 한 번 더 물어요`)
            continue
          }
          throw err
        }
      }
    },
  }
}

/** SDK 에러 → 앱 에러 코드. 사용자 글은 로그에 남기지 않는다. */
function fromSdkError(err, task, log) {
  if (err instanceof Anthropic.APIUserAbortError) return err // 브라우저가 연결을 끊음. 라우트가 조용히 끝낸다.
  if (err instanceof Anthropic.APIConnectionTimeoutError) return new AppError('AI_TIMEOUT', { cause: err })
  if (err instanceof Anthropic.BadRequestError) {
    log.warn(`[ai] ${task}: 요청 형식 오류 400 (${err.message})`)
    return new AppError('INTERNAL', { cause: err })
  }
  if (err instanceof Anthropic.APIError) {
    const why =
      err instanceof Anthropic.AuthenticationError ? 'API 키를 확인해 주세요'
      : err instanceof Anthropic.PermissionDeniedError ? '이 키로 쓸 수 없는 모델이에요'
      : err instanceof Anthropic.NotFoundError ? 'AI_MODEL 이름을 확인해 주세요'
      : err instanceof Anthropic.RateLimitError ? 'Anthropic 요청 한도에 걸렸어요'
      : err instanceof Anthropic.APIConnectionError ? '네트워크에 연결하지 못했어요'
      : 'AI 서버가 응답하지 않아요'
    log.warn(`[ai] ${task}: ${err.constructor.name} ${err.status ?? ''} — ${why}`)
    return new AppError('AI_UNAVAILABLE', { cause: err })
  }
  return new AppError('INTERNAL', { cause: err })
}
