// 발표 페이지 (/slides): 왼쪽은 슬라이드, 오른쪽은 폰 안에서 도는 진짜 앱 (/?demo=1, js/demo/)
// 슬라이드를 넘기면 앱도 그 장면으로 간다. 앱은 녹화된 Sonnet 답으로 돌아서 크레딧을 쓰지 않는다.
// 키: → · PageDown · Space 다음 / ← · PageUp 이전 / Home · End / F 전체 화면 / R 장면 다시
import { h, icon, setStyle } from '../js/core/dom.js'
import { setStoragePrefix } from '../js/core/storage.js'
import { applyTheme, toggleTheme, isDark, watchSystemTheme } from '../js/core/theme.js'
import { locateJamo } from '../shared/mash.js'
import { SLIDES } from './content.js'

// 앱 화면(?demo=1)과 같은 저장소를 써서 테마를 같이 바꾼다.
setStoragePrefix('bb.demo.v1.')
applyTheme()
watchSystemTheme()

const APP_W = 390
const APP_H = 844
const PHONE_PAD = 10 // 폰 테두리

let index = clampIndex(Number.parseInt(window.location.hash.slice(1), 10) - 1)
let live = SLIDES[index].live === true // true면 앱이 서버에 평소처럼 묻는다 (키가 있으면 진짜 Claude). 'live' 슬라이드는 처음부터 켠다
let wanted = sceneAt(index) // 앱에 틀어 달라고 한 장면

function clampIndex(i) {
  return Number.isInteger(i) ? Math.min(Math.max(i, 0), SLIDES.length - 1) : 0
}

/** 이 슬라이드에서 앱이 보여 줄 장면. scene이 null이면 앞 슬라이드 것을 그대로 쓴다. */
function sceneAt(i) {
  for (let j = i; j >= 0; j--) if (SLIDES[j].scene) return SLIDES[j].scene
  return 'start'
}

const appUrl = (scene) => `../?demo=1&scene=${encodeURIComponent(scene)}${live ? '&ai=live' : ''}`

// ── 오른쪽: 폰 안의 앱 ──
const frame = h('iframe', { class: 'sl-frame', title: '보조바퀴 앱. 직접 눌러 볼 수 있어요', src: appUrl(wanted) })
const screen = h('div', { class: 'sl-screen' }, frame)
const phone = h('div', { class: 'sl-phone' }, screen)
const phoneBox = h('div', { class: 'sl-phone-box' }, phone)
const status = h('span', { class: 'sl-status', role: 'status' })
const restartBtn = h('button', { type: 'button', class: 'sl-icon-btn', 'aria-label': '이 장면 처음부터 다시 (R)', title: '이 장면 처음부터 다시 (R)', onClick: () => restartScene() },
  icon('reroll', { size: 18, stroke: 2 }))
const replayOpt = h('button', { type: 'button', class: 'sl-seg__opt', onClick: () => setLive(false) }, '녹화 답')
const liveOpt = h('button', { type: 'button', class: 'sl-seg__opt', onClick: () => setLive(true) }, '실제 AI')
const note = h('p', { class: 'sl-device__note' })

const device = h('aside', { class: 'sl-device', 'aria-label': '실제 앱 화면' },
  h('div', { class: 'sl-device__head' },
    h('span', { class: 'sl-live' }, h('span', { class: 'sl-live__dot', 'aria-hidden': 'true' }), '실제 앱'),
    status,
    restartBtn,
    h('div', { class: 'sl-seg', role: 'group', 'aria-label': 'AI 답' }, replayOpt, liveOpt),
  ),
  phoneBox,
  note,
)

function paintMode() {
  replayOpt.setAttribute('aria-pressed', String(!live))
  liveOpt.setAttribute('aria-pressed', String(live))
  note.textContent = live
    ? (serverAI === 'mock'
        ? '이 서버(수업 배포 주소)에는 AI 키가 없어서 예시 응답으로 답해요. 앱 화면에도 "예시 응답"이 표시돼요.'
        : serverAI === 'relay'
          ? '수업 서버에는 AI 키가 없어서, AI 요청만 키가 있는 Render 서버를 거쳐 진짜 Claude가 답해요. Render가 답하지 못하면 예시 응답으로 대신 답해요.'
          : '서버가 평소처럼 답해요. 키가 있으면 진짜 Claude를 불러요.')
    : 'Sonnet 5.5가 실제로 낸 답을 녹화해 썼어요. 녹화에 없는 요청은 예시 응답으로 답해요.'
}

// 이 슬라이드를 띄운 서버가 어떻게 답하는지 본다 (anthropic · relay(Render를 거침) · mock). mock 서버에서 '실제 AI'라고 쓰면 안 되는 걸 되는 것처럼 보이게 된다.
let serverAI = null
fetch('../api/health').then((r) => r.json()).then((j) => {
  serverAI = j?.data?.provider ?? null
  liveOpt.textContent = serverAI === 'mock' ? '서버 답' : '실제 AI'
  paintMode()
}).catch(() => {})

function setLive(on) {
  if (live === on) return
  live = on
  paintMode()
  frame.src = appUrl(wanted)
}

// 폰 크기를 오른쪽 칸에 맞춘다. 앱은 늘 390×844로 그리고 통째로 줄인다.
function fitPhone() {
  const w = phoneBox.clientWidth - PHONE_PAD * 2
  const hgt = phoneBox.clientHeight - PHONE_PAD * 2
  const scale = Math.max(0.3, Math.min(1, w / APP_W, hgt / APP_H))
  setStyle(phone, { '--s': scale.toFixed(4) })
}
new ResizeObserver(fitPhone).observe(phoneBox)

// ── 앱과 주고받기 (js/demo/demo.js) ──
function send(message) {
  frame.contentWindow?.postMessage({ type: 'bb-demo', ...message }, window.location.origin)
}

function syncScene() {
  const scene = sceneAt(index)
  if (scene === wanted) return
  wanted = scene
  send({ cmd: 'goto', scene })
}

function restartScene() {
  send({ cmd: 'goto', scene: wanted, fresh: true })
}

window.addEventListener('message', (e) => {
  if (e.origin !== window.location.origin || e.source !== frame.contentWindow || e.data?.type !== 'bb-demo') return
  const { event } = e.data
  if (event === 'ready' && e.data.scene !== wanted) send({ cmd: 'goto', scene: wanted })
  if (event === 'key') onKey(e.data.key)
  if (event === 'scene') {
    // 장면이 앱 안의 입력창 · 마인드맵에 포커스를 옮겨도 키보드로 슬라이드를 넘길 수 있게 되찾는다.
    if (document.activeElement === frame) stage.focus({ preventScroll: true })
    status.textContent = { running: '장면 트는 중…', failed: '장면을 다 틀지 못했어요' }[e.data.state] ?? ''
    status.classList.toggle('is-failed', e.data.state === 'failed')
  }
})

// ── 왼쪽: 슬라이드 ──
const sectionEl = h('span', { class: 'sl-section' })
const counter = h('span', { class: 'sl-counter', 'aria-live': 'polite' })
const slideEl = h('article', { class: 'sl-slide' })
const bar = h('span', { class: 'sl-progress__bar' })
const prevBtn = h('button', { type: 'button', class: 'sl-nav-btn sl-nav-btn--prev', 'aria-label': '이전 슬라이드', onClick: () => go(index - 1) }, icon('chevronRight', { size: 22, stroke: 2.2 }))
const nextBtn = h('button', { type: 'button', class: 'sl-nav-btn', 'aria-label': '다음 슬라이드', onClick: () => go(index + 1) }, icon('chevronRight', { size: 22, stroke: 2.2 }))
const themeBtn = h('button', { type: 'button', class: 'sl-icon-btn', onClick: () => switchTheme() })
const fullBtn = h('button', { type: 'button', class: 'sl-icon-btn', 'aria-label': '전체 화면 (F)', title: '전체 화면 (F)', onClick: () => toggleFullscreen() }, icon('fit', { size: 18, stroke: 2 }))

const stage = h('section', { class: 'sl-stage', 'aria-roledescription': '슬라이드', tabindex: '-1' },
  h('header', { class: 'sl-top' }, h('span', { class: 'sl-brand' }, '보조바퀴'), sectionEl, counter),
  slideEl,
  h('footer', { class: 'sl-bar' },
    prevBtn,
    h('div', { class: 'sl-progress', 'aria-hidden': 'true' }, bar),
    nextBtn,
    themeBtn,
    fullBtn,
  ),
)

document.getElementById('slides').append(stage, device)

function go(i) {
  const next = clampIndex(i)
  if (next === index) return
  index = next
  window.history.replaceState(null, '', `#${index + 1}`)
  render()
  syncScene()
  // 마지막 '직접 써 보기'는 녹화 답이 아니라 서버(진짜 Claude)가 답한다. 처음 화면에서 새로 시작한다.
  if (SLIDES[index].live && !live) setLive(true)
}

function render() {
  const slide = SLIDES[index]
  document.title = `${slide.title} · 보조바퀴 발표`
  sectionEl.textContent = slide.section
  counter.textContent = `${index + 1} / ${SLIDES.length}`
  setStyle(bar, { width: `${((index + 1) / SLIDES.length) * 100}%` })
  prevBtn.disabled = index === 0
  nextBtn.disabled = index === SLIDES.length - 1
  slideEl.className = ['sl-slide', slide.cover && 'sl-slide--cover'].filter(Boolean).join(' ')
  slideEl.replaceChildren(...[
    h(slide.cover ? 'h1' : 'h2', { class: 'sl-title' }, slide.title),
    slide.lead && h('p', { class: 'sl-lead' }, slide.lead),
    ...(slide.blocks ?? []).map(block),
    slide.hint && h('p', { class: 'sl-hint' }, slide.hint),
  ].filter(Boolean))
}

/** **굵게** · `코드` 만 알아본다. 나머지는 글자 그대로 */
function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((part) => {
    if (part.startsWith('**')) return h('b', {}, part.slice(2, -2))
    if (part.startsWith('`')) return h('code', {}, part.slice(1, -1))
    return part
  })
}

const TONES = ['orange'] // AI가 찾은 조각은 모두 주황 (기말 테마)

function block(b) {
  if (b.type === 'list') return h('ul', { class: 'sl-list' }, b.items.map((item) => h('li', {}, rich(item))))
  if (b.type === 'steps') {
    return h('ol', { class: 'sl-steps' }, b.items.map((item, i) =>
      h('li', { class: 'sl-step' },
        h('span', { class: 'sl-step__n' }, String(i + 1)),
        h('span', { class: 'sl-step__title' }, item.title),
        item.text && h('span', { class: 'sl-step__text' }, item.text),
      )))
  }
  if (b.type === 'cards') {
    return h('div', { class: 'sl-cards' }, b.items.map((item) =>
      h('div', { class: ['sl-card', item.tone && `sl-card--${item.tone}`] },
        h('h3', { class: 'sl-card__title' }, item.title),
        h('p', { class: 'sl-card__text' }, rich(item.text)),
      )))
  }
  if (b.type === 'table') {
    const cellOf = (cell, j) => (j === b.status ? h('span', { class: ['sl-status-cell', `is-${statusTone(cell)}`] }, cell) : rich(cell))
    return h('table', { class: ['sl-table', b.size === 'small' && 'sl-table--small'] },
      h('thead', {}, h('tr', {}, b.head.map((cell) => h('th', { scope: 'col' }, cell)))),
      h('tbody', {}, b.rows.map((row, i) => h('tr', { class: i === b.mark ? 'is-marked' : null }, row.map((cell, j) => h(j === 0 ? 'th' : 'td', j === 0 ? { scope: 'row' } : {}, cellOf(cell, j)))))),
    )
  }
  if (b.type === 'branch') return branchBlock(b)
  if (b.type === 'people') {
    return h('ul', { class: 'sl-people' }, b.items.map((p) =>
      h('li', {}, h('span', { class: 'sl-people__name' }, p.name), h('span', { class: 'sl-people__role' }, p.role))))
  }
  if (b.type === 'route') {
    return h('div', { class: 'sl-route' },
      h('p', { class: 'sl-route__url' }, h('span', { class: 'sl-dot is-blue', 'aria-hidden': 'true' }), b.url),
      h('ol', { class: 'sl-route__steps' }, b.items.map((item, i) =>
        h('li', {}, h('span', { class: 'sl-route__n' }, String(i + 1).padStart(2, '0')), h('span', {}, item)))),
    )
  }
  if (b.type === 'notice') {
    return h('p', { class: 'sl-notice' }, h('span', { class: 'sl-dot is-orange', 'aria-hidden': 'true' }), h('span', {}, rich(b.text)))
  }
  if (b.type === 'pipeline') {
    return h('ol', { class: 'sl-pipe' }, b.items.map((item, i) =>
      h('li', { class: ['sl-pipe__node', i === b.items.length - 1 && 'is-end'] },
        h('span', { class: 'sl-pipe__n' }, String(i + 1).padStart(2, '0')),
        h('span', { class: 'sl-pipe__track' }, h('span', { class: 'sl-pipe__title' }, item.title)),
        h('span', { class: 'sl-pipe__text' }, rich(item.text)),
      )))
  }
  if (b.type === 'metrics') {
    return h('div', { class: 'sl-metrics' }, b.items.map((m) =>
      h('div', { class: 'sl-metric' },
        h('span', { class: 'sl-metric__label' }, m.tone && h('span', { class: ['sl-dot', `is-${m.tone}`], 'aria-hidden': 'true' }), m.label),
        h('span', { class: 'sl-metric__value' }, m.value, m.unit && h('span', { class: 'sl-metric__unit' }, m.unit)),
        h('span', { class: 'sl-metric__note' }, rich(m.note)),
      )))
  }
  if (b.type === 'case') {
    return h('ol', { class: 'sl-case' }, b.steps.map((s) =>
      h('li', { class: ['sl-case__step', s.tone && `is-${s.tone}`] },
        h('span', { class: 'sl-case__label' }, s.label),
        h('span', { class: 'sl-case__text' }, rich(s.text)),
      )))
  }
  if (b.type === 'stats') {
    return h('div', { class: 'sl-stats' }, b.items.map((item) =>
      h('div', { class: 'sl-stat' }, h('span', { class: 'sl-stat__value' }, item.value), h('span', { class: 'sl-stat__label' }, item.label))))
  }
  if (b.type === 'words') {
    return h('div', { class: 'sl-words' },
      h('div', { class: 'sl-words__row' }, b.words.map((word) => h('span', { class: 'sl-word' }, word))),
      h('span', { class: 'sl-words__arrow', 'aria-hidden': 'true' }, icon('chevronDown', { size: 26, stroke: 2.2 })),
      h('p', { class: 'sl-result' }, b.result),
    )
  }
  if (b.type === 'mash') return mashBlock(b)
  if (b.type === 'flow') {
    return h('div', { class: 'sl-flow' }, b.columns.map((col, i) => [
      i > 0 && h('span', { class: 'sl-flow__arrow', 'aria-hidden': 'true' }, icon('chevronRight', { size: 26, stroke: 2.2 })),
      h('div', { class: ['sl-flow__col', `sl-flow__col--${col.tone ?? 'ink'}`] },
        h('h3', { class: 'sl-flow__title' }, col.title),
        h('ul', {}, col.items.map((item) => h('li', {}, rich(item)))),
      ),
    ]))
  }
  if (b.type === 'shot') {
    return h('figure', { class: 'sl-shot' },
      h('div', { class: 'sl-shot__imgs' }, b.srcs.map((src) => h('img', { src, alt: b.alt, loading: 'lazy' }))),
      b.caption && h('figcaption', {}, rich(b.caption)),
    )
  }
  if (b.type === 'quote') {
    return h('figure', { class: 'sl-quote' },
      h('blockquote', {}, `“${b.text}”`),
      b.by && h('figcaption', {}, b.by),
    )
  }
  return null
}

/** 표의 결과 칸 글자로 점 색을 정한다. 파랑 = 됨, 주황 = 바뀜 · 일부 · 예외, 회색 = 안 함 */
function statusTone(text) {
  if (/안 함|—/.test(text)) return 'none'
  if (/일부|바뀜|앞당김|추가|최종|거의|미달/.test(text)) return 'orange'
  return 'blue'
}

/** 사람이 고른 단어 칩 3개가 가지 선으로 모여 AI가 만든 아이디어 카드 하나가 된다 (마인드맵 모양) */
function branchBlock(b) {
  const NS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', 'sl-branch__lines')
  svg.setAttribute('viewBox', '0 0 100 100')
  svg.setAttribute('preserveAspectRatio', 'none')
  svg.setAttribute('aria-hidden', 'true')
  b.words.forEach((_, i) => {
    // 칩 가운데 높이에서 나와 오른쪽 가운데(50)로 꺾여 모인다
    const y = ((i + 0.5) / b.words.length) * 100
    const path = document.createElementNS(NS, 'path')
    path.setAttribute('d', `M0 ${y} H45 V50 H100`)
    path.setAttribute('vector-effect', 'non-scaling-stroke')
    svg.append(path)
  })
  return h('div', { class: 'sl-branch' },
    h('ul', { class: 'sl-branch__words', 'aria-label': '고른 단어' }, b.words.map((w) => h('li', { class: ['sl-chip', b.tone === 'orange' && 'is-orange'] }, w))),
    svg,
    h('div', { class: 'sl-branch__card' },
      h('span', { class: 'sl-branch__by' }, h('span', { class: 'sl-dot is-orange', 'aria-hidden': 'true' }), b.by),
      h('p', { class: 'sl-branch__idea' }, b.result),
    ),
  )
}

/** 난타 한 줄에서 AI가 읽은 글자를 칠하고, 그 아래에 읽은 낱말을 같은 색으로 늘어놓는다. */
function mashBlock(b) {
  const tone = new Map()
  b.picks.forEach((pick, i) => {
    for (const at of locateJamo(b.mash, pick.jamo) ?? []) tone.set(at, TONES[i % TONES.length])
  })
  return h('div', { class: 'sl-mash' },
    h('p', { class: 'sl-mash__line', 'aria-label': `난타 ${b.mash}` },
      [...b.mash].map((ch, i) => h('span', { class: ['sl-mash__ch', tone.has(i) && `is-${tone.get(i)}`] }, ch))),
    h('ul', { class: 'sl-mash__picks' }, b.picks.map((pick, i) =>
      h('li', { class: `is-${TONES[i % TONES.length]}` },
        h('span', { class: 'sl-mash__jamo' }, pick.jamo),
        icon('chevronRight', { size: 20, stroke: 2.2 }),
        h('span', {}, pick.reading),
      ))),
    h('p', { class: 'sl-result' }, b.result),
  )
}

// ── 키 · 테마 · 전체 화면 ──
function onKey(key) {
  if (key === 'ArrowRight' || key === 'PageDown' || key === ' ') go(index + 1)
  else if (key === 'ArrowLeft' || key === 'PageUp') go(index - 1)
  else if (key === 'Home') go(0)
  else if (key === 'End') go(SLIDES.length - 1)
}

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest?.('button')) return
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
  if (key === 'f') return toggleFullscreen()
  if (key === 'r') return restartScene()
  if (['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
    e.preventDefault()
    onKey(e.key)
  }
})

function paintTheme() {
  const dark = isDark()
  themeBtn.setAttribute('aria-label', dark ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기')
  themeBtn.replaceChildren(icon(dark ? 'sun' : 'moon', { size: 18, stroke: 1.9 }))
}

function switchTheme() {
  toggleTheme()
  paintTheme()
  send({ cmd: 'theme' })
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.()
  else document.documentElement.requestFullscreen?.().catch(() => {})
}

paintMode()
paintTheme()
render()
