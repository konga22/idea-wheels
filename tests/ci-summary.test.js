// CI 테스트 요약 스크립트: 실패·통과·건너뜀을 맞게 세고, 실패 이유를 표에 싣는다
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseJunit, summarize, toMarkdown } from '../scripts/ci-test-summary.mjs'

// node --test 의 junit 리포터가 실제로 쓴 모양 (2026-12-02 /common/health 일부러 고장 실습에서 가져옴)
const XML = `<?xml version="1.0" encoding="utf-8"?>
<testsuites>
	<testcase name="GET /api/health: 200" time="0.012" classname="test" file="C:\\x\\tests\\server.test.js"/>
	<testcase name="GET /common/health: DB_HOST 가 없으면 200" time="0.015" classname="test" file="C:\\x\\tests\\server.test.js">
		<failure type="testCodeFailure" message="Expected values to be strictly equal:&#10;&#10;503 !== 200">
[Error [ERR_TEST_FAILURE]: Expected values to be strictly equal:
503 !== 200
]
		</failure>
	</testcase>
	<testcase name="나중에 할 것 &amp; 건너뜀" time="0" classname="test" file="/x/tests/words.test.js">
		<skipped type="skipped" message="TODO"/>
	</testcase>
</testsuites>`

test('parseJunit: 통과·실패·건너뜀과 파일 이름, 실패 메시지를 꺼낸다', () => {
  const cases = parseJunit(XML)
  assert.deepEqual(cases.map((c) => c.status), ['passed', 'failed', 'skipped'])
  assert.equal(cases[1].file, 'server.test.js', '윈도 경로에서도 파일 이름만 남긴다')
  assert.equal(cases[1].message, 'Expected values to be strictly equal: 503 !== 200')
  assert.equal(cases[2].name, '나중에 할 것 & 건너뜀', 'XML 이스케이프를 푼다')
})

test('summarize + toMarkdown: 실패가 있으면 FAILURE 와 실패 표를 보여 준다', () => {
  const s = summarize(parseJunit(XML))
  assert.deepEqual([s.status, s.total, s.passed, s.failed, s.skipped], ['FAILURE', 3, 1, 1, 1])
  const md = toMarkdown(s, 'https://example.test/report')
  assert.match(md, /\*\*FAILURE\*\* \| 전체 3 \| 통과 1 \| 실패 1 \| 건너뜀 1/)
  assert.match(md, /\| server\.test\.js \| GET \/common\/health: DB_HOST 가 없으면 200 \| Expected values to be strictly equal: 503 !== 200 \|/)
  assert.match(md, /\[HTML 리포트 받기\]\(https:\/\/example\.test\/report\)/)
})

test('summarize: 테스트가 하나도 없으면 SUCCESS 가 아니라 NO TESTS', () => {
  assert.equal(summarize(parseJunit('<testsuites></testsuites>')).status, 'NO TESTS')
})
