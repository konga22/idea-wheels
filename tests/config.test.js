import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadConfig } from '../server/config.js'

test('키가 없으면 mock으로 시작한다', () => {
  const config = loadConfig({})
  assert.equal(config.aiProvider, 'mock')
  assert.equal(config.port, 3000)
  assert.equal(config.aiModel, 'claude-sonnet-5-5')
  assert.deepEqual(config.warnings, [])
})

test('키가 있으면 anthropic이 기본값이다', () => {
  assert.equal(loadConfig({ ANTHROPIC_API_KEY: 'test-key' }).aiProvider, 'anthropic')
})

test('anthropic을 골랐는데 키가 없으면 mock으로 바꾸고 알린다', () => {
  const config = loadConfig({ AI_PROVIDER: 'anthropic' })
  assert.equal(config.aiProvider, 'mock')
  assert.equal(config.warnings.length, 1)
})

test('키가 있어도 mock을 고르면 mock이다', () => {
  assert.equal(loadConfig({ AI_PROVIDER: 'mock', ANTHROPIC_API_KEY: 'test-key' }).aiProvider, 'mock')
})

test('모르는 AI_PROVIDER는 시작을 막는다', () => {
  assert.throws(() => loadConfig({ AI_PROVIDER: 'openai' }), /AI_PROVIDER/)
})

test('숫자 설정이 이상하면 기본값을 쓴다', () => {
  const config = loadConfig({ PORT: 'abc', AI_DAILY_LIMIT: '-3', AI_MODEL: ' claude-haiku-5-5 ' })
  assert.equal(config.port, 3000)
  assert.equal(config.aiDailyLimit, 500)
  assert.equal(config.aiModel, 'claude-haiku-5-5')
})
