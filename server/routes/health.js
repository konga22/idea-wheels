import { Router } from 'express'
import { sendOk } from '../lib/http.js'

/** GET /api/health — 서버가 살아 있는지, 지금 어떤 AI로 답하는지 알려 준다. */
export function healthRoutes({ provider, version }) {
  const router = Router()
  router.get('/health', (req, res) => {
    sendOk(res, { status: 'ok', version, provider: provider.name, model: provider.model })
  })
  return router
}
