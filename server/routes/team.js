// [팀 기능]
//   POST /api/ideas/random — 주제 + 난타 → 해독 조각 3개 + 아이디어 + 마인드맵 씨앗
//   POST /api/map/grow     — 가지 하나 → 하위 가지 2~3개
//   POST /api/map/wild     — 가지 하나 + 난타 → 엉뚱한 하위 가지 2개
//   POST /api/map/bridge   — 가지 두 개 → 잇는 아이디어 1개
import { Router } from 'express'
import { sendOk } from '../lib/http.js'
import { AppError } from '../lib/errors.js'
import { validateBody, callAI, publicMeta } from '../lib/aiCall.js'
import { RandomRequest, GrowRequest, WildRequest, BridgeRequest } from '../ai/schemas.js'
import { isValidMash, mashContains } from '../../shared/mash.js'

/**
 * @param {{ providerFor: (req: import('express').Request) => import('../ai/provider.js').AIProvider, rateLimit: import('express').RequestHandler, log?: Console }} deps
 */
export function teamRoutes({ providerFor, rateLimit, log = console }) {
  const router = Router()

  router.post('/ideas/random', validateBody(RandomRequest), checkMash, rateLimit, async (req, res) => {
    const input = res.locals.input
    const result = await callAI(req, res, providerFor(req), 'decode', input, log)
    if (!result) return
    const { fragments, ...rest } = result.data
    sendOk(res, {
      // 조각 자모가 난타 안에 정말 이어서 있는지 기록한다. 발표 모드가 이 값을 그대로 보여 준다.
      fragments: fragments.map((f) => ({ ...f, verified: mashContains(input.mash, f.jamo) })),
      ...rest,
      meta: publicMeta(result.meta),
    })
  })

  router.post('/map/grow', validateBody(GrowRequest), rateLimit, async (req, res) => {
    const result = await callAI(req, res, providerFor(req), 'grow', res.locals.input, log)
    if (result) sendOk(res, { ...result.data, meta: publicMeta(result.meta) })
  })

  router.post('/map/wild', validateBody(WildRequest), checkMash, rateLimit, async (req, res) => {
    const input = res.locals.input
    const result = await callAI(req, res, providerFor(req), 'wild', input, log)
    if (!result) return
    sendOk(res, {
      children: result.data.children.map((c) => ({ ...c, verified: mashContains(input.mash, c.jamo) })),
      meta: publicMeta(result.meta),
    })
  })

  router.post('/map/bridge', validateBody(BridgeRequest), rateLimit, async (req, res) => {
    const result = await callAI(req, res, providerFor(req), 'bridge', res.locals.input, log)
    if (result) sendOk(res, { ...result.data, meta: publicMeta(result.meta) })
  })

  return router
}

function checkMash(req, res, next) {
  next(isValidMash(res.locals.input.mash) ? undefined : new AppError('MASH_INVALID'))
}
