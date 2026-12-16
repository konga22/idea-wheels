import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { loadConfig } from './config.js'
import { createProvider } from './ai/provider.js'
import { createApp } from './app.js'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
// --mock: 키가 있어도 예시 응답으로 띄운다 (크레딧 아끼기 · 발표 리허설). --port: 포트를 바꾼다.
const { values: flags } = parseArgs({ options: { mock: { type: 'boolean' }, port: { type: 'string' } }, strict: false })
const config = loadConfig({
  ...process.env,
  ...(flags.mock ? { AI_PROVIDER: 'mock' } : {}),
  ...(flags.port ? { PORT: flags.port } : {}),
})
for (const warning of config.warnings) console.warn(`[config] ${warning}`)

const provider = createProvider(config)
const app = createApp({
  provider,
  version: pkg.version,
  limits: { perDay: config.aiDailyLimit },
  relay: config.aiProvider === 'relay' ? { url: config.aiRelayUrl } : null,
  trustProxy: config.isProd,
})

app.listen(config.port, err => {
  if (err) {
    console.error(`[server] ${config.port}번 포트를 열지 못했어요:`, err.message)
    process.exit(1)
  }
  console.log(`[server] 보조바퀴 http://localhost:${config.port}  (AI: ${config.aiProvider === 'relay' ? `relay → ${config.aiRelayUrl}` : `${provider.name} ${provider.model}`})`)
})
