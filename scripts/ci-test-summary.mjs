// 테스트 결과(JUnit XML)를 읽어 사람이 볼 요약을 만든다. (수업 14주차: 초록불 안을 열어 보기)
// - GitHub Actions 실행 화면 아래(Summary)에 표: 상태 | 전체 | 통과 | 실패 | 건너뜀, 파일별 개수, 실패한 테스트
// - test-results/index.html: 같은 내용을 브라우저로 보는 리포트 (Actions 아티팩트로 내려받음)
// 사용: node scripts/ci-test-summary.mjs [junit.xml 경로] [리포트 주소]
// 결과가 실패여도 이 스크립트는 0으로 끝난다. 실패를 막는 일은 테스트 단계가 한다.
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const xmlPath = process.argv[2] ?? 'test-results/junit.xml'
const reportUrl = process.argv[3] ?? process.env.REPORT_URL ?? ''

const decode = (s = '') =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&')
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const escapeCell = (s) => s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
const attr = (tag, name) => decode(tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1])

/** junit.xml 의 <testcase> 를 모두 꺼낸다. 실패는 <failure>, 건너뜀은 <skipped> 로 표시된다. */
export function parseJunit(xml) {
  const cases = []
  const re = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g
  for (const m of xml.matchAll(re)) {
    const head = `<testcase${m[1]}>`
    const body = m[2] ?? ''
    const failure = body.match(/<(failure|error)\b([^>]*)>([\s\S]*?)<\/\1>|<(failure|error)\b([^>]*)\/>/)
    cases.push({
      name: attr(head, 'name') ?? '',
      // path.basename 은 리눅스(CI)에서 윈도 경로의 \ 를 나누지 않는다. 어느 OS 에서 만든 결과든 같게 자른다
      file: fileName(attr(head, 'file') ?? attr(head, 'classname') ?? ''),
      time: Number(attr(head, 'time') ?? 0),
      status: failure ? 'failed' : /<skipped\b/.test(body) ? 'skipped' : 'passed',
      message: failure ? firstLine(attr(`<x${failure[2] ?? failure[5] ?? ''}>`, 'message') || decode(failure[3] ?? '')) : '',
    })
  }
  return cases
}

const fileName = (p) => p.split(/[\\/]/).pop()

const firstLine = (s) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 3).join(' ').slice(0, 300)

export function summarize(cases) {
  const count = (st) => cases.filter((c) => c.status === st).length
  const total = cases.length
  const failed = count('failed')
  const byFile = new Map()
  for (const c of cases) {
    const f = byFile.get(c.file) ?? { file: c.file, total: 0, failed: 0, skipped: 0, time: 0 }
    f.total++
    if (c.status === 'failed') f.failed++
    if (c.status === 'skipped') f.skipped++
    f.time += c.time
    byFile.set(c.file, f)
  }
  return {
    status: total === 0 ? 'NO TESTS' : failed > 0 ? 'FAILURE' : 'SUCCESS',
    total,
    passed: count('passed'),
    failed,
    skipped: count('skipped'),
    time: cases.reduce((s, c) => s + c.time, 0),
    files: [...byFile.values()].sort((a, b) => a.file.localeCompare(b.file)),
    failures: cases.filter((c) => c.status === 'failed'),
  }
}

export function toMarkdown(s, link = '') {
  const lines = [
    '### 테스트 결과',
    '',
    `**${s.status}** | 전체 ${s.total} | 통과 ${s.passed} | 실패 ${s.failed} | 건너뜀 ${s.skipped} | ${s.time.toFixed(2)}초`,
    '',
  ]
  if (s.failures.length) {
    lines.push('#### 실패한 테스트', '', '| 파일 | 테스트 | 실패 메시지 |', '|---|---|---|')
    for (const f of s.failures) lines.push(`| ${escapeCell(f.file)} | ${escapeCell(f.name)} | ${escapeCell(f.message)} |`)
    lines.push('')
  }
  lines.push('<details><summary>파일별 개수</summary>', '', '| 파일 | 전체 | 실패 | 건너뜀 |', '|---|---|---|---|')
  for (const f of s.files) lines.push(`| ${escapeCell(f.file)} | ${f.total} | ${f.failed} | ${f.skipped} |`)
  lines.push('', '</details>', '')
  if (link) lines.push(`[HTML 리포트 받기](${link}) — zip 을 풀어 \`index.html\` 을 연다.`, '')
  return lines.join('\n')
}

export function toHtml(s, cases) {
  const row = (c) =>
    `<tr class="${c.status}"><td>${escapeHtml(c.file)}</td><td>${escapeHtml(c.name)}</td><td>${c.status}</td><td>${(c.time * 1000).toFixed(1)}ms</td><td>${escapeHtml(c.message)}</td></tr>`
  const ordered = [...cases].sort((a, b) => (a.status === 'failed' ? -1 : 0) - (b.status === 'failed' ? -1 : 0))
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>테스트 결과 ${s.status}</title>
<style>
body{font-family:system-ui,sans-serif;margin:24px;color:#222}
.big{font-size:20px;margin:8px 0 16px}
table{border-collapse:collapse;width:100%;font-size:14px}
th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left;vertical-align:top}
tr.failed td{color:#b00020}
.FAILURE{color:#b00020}.SUCCESS{color:#0a7a3d}
</style></head><body>
<h1>테스트 결과 <span class="${s.status}">${s.status}</span></h1>
<p class="big">tests ${s.total} · failures ${s.failed} · ignored ${s.skipped} · duration ${s.time.toFixed(2)}s · successful ${s.total ? Math.round((s.passed / s.total) * 100) : 0}%</p>
<table><thead><tr><th>파일</th><th>테스트</th><th>결과</th><th>시간</th><th>실패 메시지</th></tr></thead>
<tbody>${ordered.map(row).join('\n')}</tbody></table>
</body></html>
`
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (!existsSync(xmlPath)) {
    console.log(`테스트 결과 파일이 없어요: ${xmlPath} (테스트가 시작되기 전에 멈췄을 수 있어요)`)
    process.exit(0)
  }
  const cases = parseJunit(readFileSync(xmlPath, 'utf8'))
  const s = summarize(cases)
  const md = toMarkdown(s, reportUrl)
  const out = join(dirname(xmlPath), 'index.html')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, toHtml(s, cases))
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n')
  console.log(`TEST RESULT: ${s.status} | total=${s.total} passed=${s.passed} failed=${s.failed} skipped=${s.skipped}`)
  console.log(`HTML report: ${out}`)
}
