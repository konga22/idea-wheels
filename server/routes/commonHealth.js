import { Router } from 'express'
import net from 'node:net'

// 수업 배포 서버(daelim.minq.live/teamN)는 GET /common/health 가
// 200 + { status: 'ok', database: 'up' } 이어야 새 이미지를 받아들이고, 아니면 이전 버전으로 되돌린다.
// 이 앱은 DB를 쓰지 않지만 수업 서버는 팀 DB 주소(DB_HOST)를 넣어 준다. 그래서 그 DB에 실제로 닿는지 확인해 알려 준다.

/**
 * DB_HOST 를 host·port 로 바꾼다. 'jdbc:mysql://mysql:3306/db?x=1' 과 'mysql:3306' 모두 받는다.
 * @param {string | undefined} value
 * @returns {{ host: string, port: number } | null}  값이 없으면 null
 */
export function parseDbHost(value) {
  const text = value?.trim()
  if (!text) return null
  const match = text.match(/^(?:jdbc:)?(?:[a-z0-9+]+:\/\/)?([^:/?#]+)(?::(\d+))?/i)
  if (!match) return null
  return { host: match[1], port: match[2] ? Number(match[2]) : 3306 }
}

/** host:port 에 TCP 연결이 열리는지 본다. 로그인·쿼리는 하지 않는다. */
export function canConnect({ host, port }, timeoutMs = 2000) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port })
    const done = (ok) => {
      socket.destroy()
      resolve(ok)
    }
    socket.setTimeout(timeoutMs, () => done(false))
    socket.once('connect', () => done(true))
    socket.once('error', () => done(false))
  })
}

/**
 * GET /common/health
 * - DB_HOST 가 없으면(내 PC·Render) 200 + database: 'not-configured'
 * - DB_HOST 가 있고 닿으면 200 + database: 'up'
 * - DB_HOST 가 있는데 안 닿으면 503 + status: 'degraded', database: 'down'
 */
export function commonHealthRoutes({ provider, version, env = process.env, check = canConnect }) {
  const router = Router()
  router.get('/common/health', async (req, res) => {
    const target = parseDbHost(env.DB_HOST)
    const database = target ? ((await check(target)) ? 'up' : 'down') : 'not-configured'
    const healthy = database !== 'down'
    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'degraded',
      database,
      version,
      provider: provider.name,
    })
  })

  // 12주차 배포 실습: 지금 어느 버전이 어느 Pod 에서 답하는지 보여 준다 (교수님 예제의 DeployDemoController 와 같은 모양).
  // 배포를 한 번 더 해 볼 때 DEPLOY_DEMO_VERSION 값을 바꾼다.
  router.get('/common/deploy-demo', (req, res) => {
    res.json({ version: DEPLOY_DEMO_VERSION, pod: env.HOSTNAME || 'local' })
  })
  return router
}

export const DEPLOY_DEMO_VERSION = 'team1-v2'
