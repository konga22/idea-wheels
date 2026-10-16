import express from 'express'
import { fileURLToPath } from 'node:url'
import { requestId, securityHeaders } from './lib/http.js'
import { errorHandler, notFound } from './lib/errors.js'
import { createRateLimit } from './lib/rateLimit.js'
import { healthRoutes } from './routes/health.js'
import { mainRoutes } from './routes/main.js'
import { teamRoutes } from './routes/team.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

/**
 * Express 앱을 만든다. 서버 시작(listen)은 index.js가 한다. 테스트는 이 함수로 앱만 띄운다.
 * @param {{
 *   provider: import('./ai/provider.js').AIProvider,
 *   version?: string,
 *   limits?: { perMinute?: number, perDay?: number },
 *   trustProxy?: boolean,  배포(Render)처럼 프록시 뒤에서 돌 때 true. 그래야 요청 제한이 실제 IP로 센다.
 *   log?: Console,
 * }} deps
 */
export function createApp({ provider, version = '0.0.0', limits = {}, trustProxy = false, log = console }) {
  const app = express()
  app.disable('x-powered-by')
  if (trustProxy) app.set('trust proxy', 1)
  app.use(securityHeaders)
  app.use(requestId)

  const rateLimit = createRateLimit(limits)
  const api = express.Router()
  api.use(express.json({ limit: '16kb' }))
  api.use(healthRoutes({ provider, version }))
  api.use(mainRoutes({ provider, rateLimit, log }))
  api.use(teamRoutes({ provider, rateLimit, log }))
  api.use(notFound)
  app.use('/api', api)

  app.use('/shared', express.static(ROOT + 'shared'))
  app.use(express.static(ROOT + 'public'))
  app.use(errorHandler)
  return app
}
