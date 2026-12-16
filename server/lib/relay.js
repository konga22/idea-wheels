// 수업 서버처럼 Claude 키를 둘 수 없는 곳에서, AI 요청만 키가 있는 우리 서버(Render)에 그대로 넘겨 답을 받아 온다.
// 키는 Render 에만 있다. Render 가 답하지 못하면(꺼짐 · 잠듦 · 시간 초과 · 5xx · 요청 제한) 이 서버가 예시 응답으로 대신 답하고,
// 그 답에는 meta.provider 'mock' 이 붙어 화면에 '예시 응답' 표시가 뜬다.

/** 넘기는 AI 주소 (api 라우터 기준 경로) */
export const RELAY_PATHS = new Set(['/ideas/combo', '/ideas/random', '/map/grow', '/map/wild', '/map/bridge'])
/** 넘긴 요청에 붙이는 표시. 이 표시가 붙어 들어온 요청은 다시 넘기지 않는다 (Render 가 키를 잃어도 자기에게 끝없이 넘기지 않게) */
export const RELAY_HEADER = 'x-bb-relay'
// 브라우저는 35초(public/js/core/api.js), 해독(/ideas/random)은 55초(randomFlow.js)를 기다린다.
// 그 안에 예시 응답까지 돌려주도록 조금 먼저 끊는다. 해독은 Render 에서 25초씩 최대 두 번 기다린다 (anthropic.js).
export const RELAY_TIMEOUT_MS = 30_000
export const RELAY_SLOW_TIMEOUT_MS = { '/ideas/random': 50_000 }

/**
 * @param {{ baseUrl: string, timeoutMs?: number, fetchImpl?: typeof fetch, log?: Pick<Console, 'warn'> }} options
 * @returns {import('express').RequestHandler}
 */
export function createRelay({ baseUrl, timeoutMs, fetchImpl = fetch, log = console }) {
  const base = baseUrl.replace(/\/+$/, '')
  return async function relay(req, res, next) {
    if (req.method !== 'POST' || !RELAY_PATHS.has(req.path)) return next()
    // 발표 페이지의 녹화 답 요청(x-bb-ai: mock)과, 이미 한 번 넘어온 요청은 여기서 답한다.
    if (req.get('x-bb-ai') === 'mock' || req.get(RELAY_HEADER)) return next()
    // 사용자가 멈추거나 창을 닫으면 Render 에 보낸 요청도 끊어서 크레딧을 아낀다.
    const gone = new AbortController()
    const onClose = () => { if (!res.writableFinished) gone.abort() }
    res.on('close', onClose)
    const wait = timeoutMs ?? RELAY_SLOW_TIMEOUT_MS[req.path] ?? RELAY_TIMEOUT_MS
    try {
      const upstream = await fetchImpl(`${base}/api${req.path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', [RELAY_HEADER]: '1' },
        body: JSON.stringify(req.body ?? {}),
        signal: AbortSignal.any([AbortSignal.timeout(wait), gone.signal]),
      })
      if (upstream.status >= 500 || upstream.status === 429) throw new Error(`Render 응답 ${upstream.status}`)
      const text = await upstream.text()
      // 400(입력 오류) 같은 답은 Render 가 판단한 그대로 돌려준다.
      res.status(upstream.status).type(upstream.headers.get('content-type') ?? 'application/json').send(text)
    } catch (err) {
      if (gone.signal.aborted) return
      log.warn(`[relay] ${req.path}: ${err?.message ?? err} → 예시 응답으로 대신 답해요`)
      req.headers['x-bb-ai'] = 'mock'
      next()
    } finally {
      res.off('close', onClose)
    }
  }
}

// Render 무료 플랜은 한동안 안 쓰면 잠들고, 깨는 데 30~60초 걸린다. 그동안 온 AI 요청은 예시 응답으로 답하게 된다.
// 그래서 슬라이드나 앱을 열 때 부르는 /api/health 에서 Render 를 미리 깨운다. 답은 기다리지 않고, 5분에 한 번만 부른다.
export const WAKE_EVERY_MS = 5 * 60_000

/**
 * @param {{ baseUrl: string, everyMs?: number, fetchImpl?: typeof fetch, now?: () => number }} options
 * @returns {() => void}
 */
export function createWaker({ baseUrl, everyMs = WAKE_EVERY_MS, fetchImpl = fetch, now = Date.now }) {
  const url = `${baseUrl.replace(/\/+$/, '')}/api/health`
  let last = -Infinity
  return function wake() {
    if (now() - last < everyMs) return
    last = now()
    fetchImpl(url, { signal: AbortSignal.timeout(90_000) }).catch(() => {})
  }
}
