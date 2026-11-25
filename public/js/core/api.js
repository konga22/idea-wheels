// 서버 /api 호출 도구. 성공하면 data만 돌려주고, 실패하면 ApiError를 던진다.
// 서버 에러 봉투: { ok: false, error: { code, message, retryable, requestId } }
// 브라우저에서만 생기는 코드: ABORTED(사용자가 멈춤), NETWORK(서버에 못 닿음), AI_TIMEOUT(기다리다 끊음)

// 서버는 Claude를 15초씩 최대 두 번 기다린다. 브라우저는 그보다 조금 더 기다린다. (해독은 randomFlow.js가 더 길게 준다)
const DEFAULT_TIMEOUT_MS = 35_000

/**
 * 발표 페이지(/slides)의 앱 화면이 쓰는 녹화 답 (js/demo/). 녹화에 있는 요청은 서버 대신 그 답을 쓰고,
 * 없는 요청은 headers를 붙여 서버로 보낸다. 평소에는 null이다.
 * @type {{ answer: (method: string, path: string, body: unknown) => { data: unknown, delayMs: number } | null, headers?: Record<string, string> } | null}
 */
let replay = null

export function useReplay(next) {
  replay = next
}

export class ApiError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {{ status?: number, retryable?: boolean, requestId?: string | null }} [info]
   */
  constructor(code, message, { status = 0, retryable = false, requestId = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.retryable = retryable
    this.requestId = requestId
  }
}

/** @param {string} path 예: '/health' */
export function apiGet(path, opts) {
  return request('GET', path, opts)
}

/** @param {string} path 예: '/ideas/combo' */
export function apiPost(path, body, opts) {
  return request('POST', path, { ...opts, body })
}

/**
 * @param {'GET' | 'POST'} method
 * @param {string} path
 * @param {{ body?: unknown, signal?: AbortSignal, timeoutMs?: number }} [opts]
 */
async function request(method, path, { body, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const timeout = AbortSignal.timeout(timeoutMs)
  const combined = signal ? anySignal([signal, timeout]) : timeout

  const recorded = replay?.answer(method, path, body)
  if (recorded) {
    try {
      await pause(recorded.delayMs, combined)
    } catch (err) {
      throw abortedError(signal, timeout) ?? err
    }
    return structuredClone(recorded.data)
  }

  let res
  let payload = null
  try {
    res = await fetch(new URL('../../api' + path, import.meta.url), {
      method,
      headers: { ...replay?.headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: combined,
    })
    payload = await res.json().catch(() => null)
  } catch {
    throw abortedError(signal, timeout) ?? new ApiError('NETWORK', '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.', { retryable: true })
  }
  // 응답 본문을 읽다가 끊긴 경우
  const aborted = abortedError(signal, timeout)
  if (aborted) throw aborted

  if (res.ok && payload?.ok) return payload.data
  const err = payload?.error
  throw new ApiError(err?.code ?? 'INTERNAL', err?.message ?? '잠깐 문제가 생겼어요. 다시 시도해 주세요.', {
    status: res.status,
    retryable: err?.retryable ?? res.status >= 500,
    requestId: err?.requestId ?? res.headers.get('x-request-id'),
  })
}

function abortedError(signal, timeout) {
  if (signal?.aborted) return new ApiError('ABORTED', '요청을 멈췄어요.')
  if (timeout.aborted) return new ApiError('AI_TIMEOUT', '응답이 너무 오래 걸려요. 잠시 뒤 다시 해 주세요.', { retryable: true })
  return null
}

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(signal.reason)
    }, { once: true })
  })
}

/** AbortSignal.any가 없는 브라우저(사파리 17.3 이하)를 위한 대체 */
function anySignal(signals) {
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(signals)
  const controller = new AbortController()
  for (const sig of signals) {
    if (sig.aborted) {
      controller.abort(sig.reason)
      break
    }
    sig.addEventListener('abort', () => controller.abort(sig.reason), { once: true })
  }
  return controller.signal
}
