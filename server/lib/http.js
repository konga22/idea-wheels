import { randomUUID } from 'node:crypto'

const REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/

/** 요청마다 id를 붙인다. 브라우저가 보낸 id가 형식에 맞으면 그대로 쓴다. */
export function requestId(req, res, next) {
  const incoming = req.get('x-request-id')
  req.id = incoming && REQUEST_ID.test(incoming) ? incoming : randomUUID()
  res.set('x-request-id', req.id)
  next()
}

// 우리 서버와 Google Fonts 말고는 아무것도 불러오지 못하게 막는다. (기술 스펙 9. 보안)
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'", // 발표 페이지(/slides)가 같은 서버의 앱을 옆에 띄운다. 다른 사이트는 못 띄운다.
].join('; ')

export function securityHeaders(req, res, next) {
  res.set({
    'Content-Security-Policy': CONTENT_SECURITY_POLICY,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  })
  next()
}

export function sendOk(res, data) {
  res.json({ ok: true, data })
}
