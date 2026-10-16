// [메인 기능] POST /api/ideas/combo — 분야 + 단어 3개 → 아이디어 + 마인드맵 씨앗
import { Router } from 'express'
import { sendOk } from '../lib/http.js'
import { validateBody, callAI, publicMeta } from '../lib/aiCall.js'
import { ComboRequest } from '../ai/schemas.js'

/**
 * @param {{ provider: import('../ai/provider.js').AIProvider, rateLimit: import('express').RequestHandler, log?: Console }} deps
 */
export function mainRoutes({ provider, rateLimit, log = console }) {
  const router = Router()

  router.post('/ideas/combo', validateBody(ComboRequest), rateLimit, async (req, res) => {
    const result = await callAI(req, res, provider, 'combo', res.locals.input, log)
    if (result) sendOk(res, { ...result.data, meta: publicMeta(result.meta) })
  })

  return router
}
