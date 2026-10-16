// 서버가 돌려주는 모든 실패는 이 표의 코드 중 하나다. (기술 스펙 7. Error model)
export const ERRORS = {
  BAD_REQUEST: { status: 400, retryable: false, message: '요청 내용을 다시 확인해 주세요.' },
  MASH_INVALID: { status: 400, retryable: false, message: '리트리버가 친 글자를 읽지 못했어요.' },
  NOT_FOUND: { status: 404, retryable: false, message: '없는 주소예요.' },
  PAYLOAD_TOO_LARGE: { status: 413, retryable: false, message: '내용이 너무 길어요.' },
  AI_REFUSED: { status: 422, retryable: false, message: '이 주제로는 만들기 어려워요. 다른 주제로 해 볼까요?' },
  RATE_LIMITED: { status: 429, retryable: true, message: '잠깐 쉬었다가 다시 해 주세요.' },
  DAILY_LIMIT: { status: 429, retryable: false, message: '오늘 쓸 수 있는 횟수를 다 썼어요.' },
  INTERNAL: { status: 500, retryable: true, message: '서버에 문제가 생겼어요. 다시 시도해 주세요.' },
  AI_BAD_OUTPUT: { status: 502, retryable: true, message: 'AI 답이 이상하게 왔어요. 다시 시도해 주세요.' },
  AI_UNAVAILABLE: { status: 503, retryable: true, message: 'AI에 연결하지 못했어요. 다시 시도해 주세요.' },
  AI_TIMEOUT: { status: 504, retryable: true, message: 'AI 답이 늦어지고 있어요. 다시 시도해 주세요.' },
}

export class AppError extends Error {
  /**
   * @param {keyof typeof ERRORS} code
   * @param {{ message?: string, cause?: unknown }} [options]
   */
  constructor(code, { message, cause } = {}) {
    const known = Object.hasOwn(ERRORS, code)
    const def = known ? ERRORS[code] : ERRORS.INTERNAL
    super(message ?? def.message, { cause })
    this.name = 'AppError'
    this.code = known ? code : 'INTERNAL'
    this.status = def.status
    this.retryable = def.retryable
  }
}

/** 어떤 에러든 AppError로 바꾼다. express.json()이 던지는 본문 에러도 여기서 처리한다. */
export function toAppError(err) {
  if (err instanceof AppError) return err
  if (err?.type === 'entity.too.large') return new AppError('PAYLOAD_TOO_LARGE')
  if (err?.type === 'entity.parse.failed') return new AppError('BAD_REQUEST', { message: 'JSON 형식이 올바르지 않아요.' })
  return new AppError('INTERNAL', { cause: err })
}

export function notFound(req, res, next) {
  next(new AppError('NOT_FOUND'))
}

// Express는 인자가 4개인 함수만 에러 처리기로 인식하므로 next를 지우지 않는다.
export function errorHandler(err, req, res, next) {
  const appErr = toAppError(err)
  if (appErr.code === 'INTERNAL') console.error(`[${req.id}]`, err)
  if (res.headersSent) return next(err)
  res.status(appErr.status).json({
    ok: false,
    error: { code: appErr.code, message: appErr.message, retryable: appErr.retryable, requestId: req.id },
  })
}
