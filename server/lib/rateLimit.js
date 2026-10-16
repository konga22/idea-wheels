// AI 요청 제한: IP마다 1분에 perMinute번, 서버 전체 하루 perDay번. (기술 스펙 9. 보안)
// 서버 메모리에만 센다. 서버가 다시 뜨면 0부터 센다. 학교 과제 규모라 이걸로 충분하다.
import { AppError } from './errors.js'

const WINDOW_MS = 60_000

/**
 * @param {{ perMinute?: number, perDay?: number, now?: () => number }} [options]
 */
export function createRateLimit({ perMinute = 20, perDay = 500, now = Date.now } = {}) {
  const windows = new Map() // ip → { start, count }
  let day = ''
  let dayCount = 0

  return function rateLimit(req, res, next) {
    const t = now()
    if (windows.size > 5000) sweep(windows, t)

    const ip = req.ip ?? 'unknown'
    const win = windows.get(ip)
    if (!win || t - win.start >= WINDOW_MS) {
      windows.set(ip, { start: t, count: 1 })
    } else if (win.count >= perMinute) {
      res.set('Retry-After', String(Math.ceil((WINDOW_MS - (t - win.start)) / 1000)))
      return next(new AppError('RATE_LIMITED'))
    } else {
      win.count += 1
    }

    const today = new Date(t).toISOString().slice(0, 10)
    if (today !== day) {
      day = today
      dayCount = 0
    }
    if (dayCount >= perDay) return next(new AppError('DAILY_LIMIT'))
    dayCount += 1
    next()
  }
}

function sweep(windows, t) {
  for (const [ip, win] of windows) if (t - win.start >= WINDOW_MS) windows.delete(ip)
}
