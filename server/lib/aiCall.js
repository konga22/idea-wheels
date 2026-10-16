// 라우트에서 AI를 부르는 공통 부분: 입력 검사, 연결이 끊기면 AI 호출 취소, 로그
import { AppError } from './errors.js'

/** zod 스키마로 본문을 검사한다. 통과한 값은 res.locals.input에 둔다. */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {})
    if (!result.success) return next(new AppError('BAD_REQUEST'))
    res.locals.input = result.data
    next()
  }
}

/**
 * provider.generate를 부른다. 브라우저가 연결을 끊으면(멈추기) AI 호출도 끊고 null을 돌려준다.
 * 로그에는 작업 이름, 결과 코드, 시간, 토큰 수만 남긴다. 사용자가 쓴 글은 남기지 않는다.
 * @param {import('../ai/provider.js').AIProvider} provider
 */
export async function callAI(req, res, provider, task, input, log = console) {
  const controller = new AbortController()
  const onClose = () => {
    if (!res.writableEnded) controller.abort()
  }
  res.on('close', onClose)
  const started = Date.now()

  try {
    const result = await provider.generate(task, input, { signal: controller.signal })
    const m = result.meta
    log.info(`[${req.id}] ${task} ok ${m.provider}/${m.model} ${m.latencyMs}ms in=${m.inputTokens} out=${m.outputTokens} cacheRead=${m.cacheReadTokens} cacheWrite=${m.cacheWriteTokens}`)
    return result
  } catch (err) {
    if (controller.signal.aborted) {
      log.info(`[${req.id}] ${task} 취소 (브라우저가 연결을 끊음) ${Date.now() - started}ms`)
      return null
    }
    log.info(`[${req.id}] ${task} ${err?.code ?? 'ERROR'} ${Date.now() - started}ms`)
    throw err
  } finally {
    res.off('close', onClose)
  }
}

/** 브라우저에 보내는 meta. 토큰 수는 서버 로그에만 남긴다. */
export function publicMeta(meta) {
  return { provider: meta.provider, model: meta.model, latencyMs: meta.latencyMs, promptVersion: meta.promptVersion }
}
