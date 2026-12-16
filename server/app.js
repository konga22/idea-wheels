import express from 'express'
import { fileURLToPath } from 'node:url'
import { requestId, securityHeaders } from './lib/http.js'
import { errorHandler, notFound } from './lib/errors.js'
import { createRateLimit } from './lib/rateLimit.js'
import { createMockProvider } from './ai/mock.js'
import { createRelay, createWaker } from './lib/relay.js'
import { healthRoutes } from './routes/health.js'
import { commonHealthRoutes } from './routes/commonHealth.js'
import { mainRoutes } from './routes/main.js'
import { teamRoutes } from './routes/team.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

/**
 * Express 앱을 만든다. 서버 시작(listen)은 index.js가 한다. 테스트는 이 함수로 앱만 띄운다.
 * @param {{
 *   provider: import('./ai/provider.js').AIProvider,
 *   mock?: import('./ai/provider.js').AIProvider,  'x-bb-ai: mock'을 붙인 요청에 쓰는 예시 응답
 *   version?: string,
 *   limits?: { perMinute?: number, perDay?: number },
 *   commonHealth?: { env?: Record<string, string | undefined>, check?: Function },  /common/health 의 DB 확인을 시험에서 바꿔 끼울 때
 *   relay?: { url: string, fetchImpl?: typeof fetch, timeoutMs?: number, wakeEveryMs?: number },  AI 요청을 넘길 서버 (수업 서버 → Render). 실패하면 provider(예시 응답)가 답한다
 *   trustProxy?: boolean,  배포(Render)처럼 프록시 뒤에서 돌 때 true. 그래야 요청 제한이 실제 IP로 센다.
 *   log?: Console,
 * }} deps
 */
export function createApp({ provider, mock = createMockProvider(), version = '0.0.0', limits = {}, commonHealth = {}, relay = null, trustProxy = false, log = console }) {
  const app = express()
  app.disable('x-powered-by')
  if (trustProxy) app.set('trust proxy', 1)
  app.use(securityHeaders)
  app.use(requestId)

  const rateLimit = createRateLimit(limits)
  // 발표 페이지(/slides)의 앱 화면은 녹화해 둔 답이 없는 요청에 'x-bb-ai: mock'을 붙인다.
  // 그런 요청은 키가 있어도 예시 응답으로 답해서 크레딧을 쓰지 않는다. (비용이 줄기만 하므로 누가 붙여도 괜찮다)
  const providerFor = (req) => (req.get('x-bb-ai') === 'mock' ? mock : provider)
  const api = express.Router()
  api.use(express.json({ limit: '16kb' }))
  // health 에 보이는 AI: 넘기는 중이면 'relay' 와 넘기는 곳
  const shown = relay ? { name: 'relay', model: new URL(relay.url).host } : provider
  if (relay) {
    // 슬라이드 · 앱을 열 때 부르는 /api/health 에서 잠든 Render 를 미리 깨운다 (relay.js)
    const wake = createWaker({ baseUrl: relay.url, everyMs: relay.wakeEveryMs, fetchImpl: relay.fetchImpl })
    api.get('/health', (req, res, next) => { wake(); next() })
    api.use(createRelay({ baseUrl: relay.url, fetchImpl: relay.fetchImpl, timeoutMs: relay.timeoutMs, log }))
  }
  api.use(healthRoutes({ provider: shown, version }))
  api.use(mainRoutes({ providerFor, rateLimit, log }))
  api.use(teamRoutes({ providerFor, rateLimit, log }))
  api.use(notFound)
  app.use('/api', api)
  // 수업 배포 서버가 새 이미지를 받아들일지 정할 때 부르는 주소 (routes/commonHealth.js)
  app.use(commonHealthRoutes({ provider: shown, version, ...commonHealth }))

  // 발표 페이지 짧은 주소: /ppt → /slides/ (주소 뒤 ?·#도 그대로 간다)
  // 수업 서버처럼 /team1/ 아래에 놓여도 맞게 상대 주소로 보낸다. /ppt/ 는 한 칸 위로 올라가야 한다.
  app.get(['/ppt', '/ppt/'], (req, res) => {
    const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : ''
    res.redirect(302, `${req.path.endsWith('/') ? '../' : ''}slides/${query}`)
  })
  app.use('/shared', express.static(ROOT + 'shared'))
  app.use(express.static(ROOT + 'public'))
  app.use(errorHandler)
  return app
}
