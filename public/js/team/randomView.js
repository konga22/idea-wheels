// [팀 기능] 랜덤 아이디어 메시지 그리기: 주제 칩(topics), 리트리버 로딩 → 찾은 조각(decode)
import { h, icon, whileShown } from '../core/dom.js'
import { seconds } from '../core/format.js'
import { keyboard, foundChip } from './retriever.js'
import { locateJamo } from '../../shared/mash.js'
import { tickFor, glowParts, TYPING_MS, FIRST_TICK, LAST_TICK } from './loadingTicks.js'

// 화면 읽기 프로그램에는 문구가 바뀔 때마다가 아니라 단계가 바뀔 때만 알린다.
const STAGE_NOTICE = [FIRST_TICK, 'AI가 답을 찾는 중이에요', LAST_TICK]

/** @param {{ submitTopic: (topic: string) => void }} actions */
export function createRandomViews(actions) {
  return {
    topics: (msg, state) =>
      h('div', { class: 'bb-ai' },
        h('p', { class: 'bb-ai-text' }, msg.text),
        h('div', { class: 'bb-choices' },
          msg.options.map((topic) =>
            h('button', {
              type: 'button',
              class: ['bb-choice', 'bb-choice--random'],
              disabled: state.busy,
              onClick: () => actions.submitTopic(topic),
            }, topic),
          ),
        ),
      ),

    decode: (msg, state) => {
      if (msg.doneMs != null) return decoded(msg, state.presenter)
      return state.presenter ? logic(msg) : decoding(msg)
    },
  }
}

/** 기다리는 동안: 발도장 자판 + 찾은 조각 + 돌아가는 문구 (loadingTicks.js) */
function decoding(msg) {
  const found = msg.found ?? []
  const secs = h('span', { class: 'bb-loading__secs' })
  const shimmer = h('span', { class: 'bb-shimmer', 'aria-hidden': 'true', hidden: true })
  const ticker = h('div', { class: 'bb-ticker', 'aria-hidden': 'true' })
  const live = h('span', { class: 'visually-hidden' })

  const el = h('div', { class: 'bb-loading', role: 'status' },
    h('div', { class: 'bb-loading__head' }, h('span', { class: 'bb-loading__title' }, '엉뚱한 리트리버가 타이핑 중'), secs),
    // 답이 오면 찾은 조각 글자를, 그 전에는 난타 글자를 밟는다.
    keyboard(msg.found ? found.map((f) => f.jamo).join('') : msg.mash),
    h('div', { class: 'bb-found-list' }, found.map((f, i) => foundChip(f, i, true)), shimmer),
    ticker,
    live,
  )

  let shownTick = null
  let lastStage = -1
  whileShown(el, () => {
    const elapsed = Date.now() - msg.startedAt
    const stage = msg.found ? 2 : elapsed < TYPING_MS ? 0 : 1
    secs.textContent = seconds(msg.startedAt)
    shimmer.hidden = Boolean(msg.found) || stage === 0
    const tick = tickFor(elapsed, Boolean(msg.found))
    if (tick !== shownTick) {
      // 새 문구는 아래에서 올라온다. 처음 그릴 때는 그냥 보여 준다.
      ticker.replaceChildren(h('span', { class: ['bb-ticker__line', shownTick !== null && 'is-new'] },
        glowParts(tick).map(([text, glow]) => (glow ? h('span', { class: 'bb-glow' }, text) : text))))
      shownTick = tick
    }
    if (stage !== lastStage) {
      lastStage = stage
      live.textContent = STAGE_NOTICE[stage]
    }
  })
  return el
}

/** 끝난 뒤: 한 줄 요약 + 찾은 조각. 발표 모드면 읽은 자모도 같이 보여 준다. */
function decoded(msg, presenter) {
  const found = msg.found ?? []
  return h('div', { class: 'bb-decoded' },
    h('span', { class: 'bb-decoded__head' },
      icon('check', { size: 16, stroke: 2.2, className: 'bb-decoded__check' }),
      presenter ? '해독 완료 · ' : `엉뚱한 조각 ${found.length}개를 찾았어요 · `,
      h('span', { class: 'bb-mono' }, `${(msg.doneMs / 1000).toFixed(1)}초`),
    ),
    h('div', { class: 'bb-decoded__chips' }, found.map((f) => (presenter ? jamoChip(f) : foundChip(f)))),
  )
}

function jamoChip(fragment) {
  return h('span', { class: 'bb-found bb-found--jamo' },
    h('span', { class: ['bb-jamo', fragment.verified === false && 'is-unverified'] }, fragment.jamo),
    fragment.label,
  )
}

/**
 * 발표 모드: 난타가 한 글자씩 찍히고, 답이 오면 AI가 읽은 조각 글자를 칠한 뒤 '자모 → 낱말'을 보여 준다.
 */
function logic(msg) {
  const chars = [...msg.mash]
  const hits = new Set((msg.found ?? []).flatMap((f) => locateJamo(msg.mash, f.jamo) ?? []))
  const spans = chars.map((ch, i) => h('span', { class: ['bb-logic__ch', hits.has(i) && 'is-hit'] }, ch))
  const caret = h('span', { class: 'bb-logic__caret', 'aria-hidden': 'true' }, '▍')
  const secs = h('span', { class: 'bb-loading__secs' })
  const pending = h('div', { class: 'bb-logic__row', 'aria-hidden': 'true', hidden: true },
    h('span', { class: 'bb-shimmer bb-logic__jamo-skel' }),
    h('span', { class: 'bb-shimmer bb-logic__label-skel' }),
  )

  const el = h('div', { class: 'bb-loading bb-logic', role: 'status' },
    h('div', { class: 'bb-loading__head' },
      h('span', { class: 'bb-loading__title' }, '해독하는 중', h('span', { class: 'bb-badge-dark' }, '발표 모드')),
      secs,
    ),
    h('p', { class: 'bb-logic__mash', 'aria-label': `난타 ${msg.mash}` }, spans, caret),
    h('div', { class: 'bb-logic__rows' },
      (msg.found ?? []).map((f, i) =>
        h('div', { class: 'bb-logic__row bb-in', style: { 'animation-delay': `${i * 0.35}s` } },
          h('span', { class: ['bb-jamo', 'bb-jamo--wide', f.verified === false && 'is-unverified'] }, f.jamo),
          icon('chevronRight', { size: 16, stroke: 2, className: 'bb-logic__arrow' }),
          h('span', { class: 'bb-logic__label' }, f.label),
        )),
      pending,
    ),
  )

  whileShown(el, () => {
    const elapsed = Date.now() - msg.startedAt
    const typed = msg.found ? chars.length : Math.min(chars.length, Math.ceil((elapsed / TYPING_MS) * chars.length))
    spans.forEach((span, i) => { span.hidden = i >= typed })
    caret.hidden = typed >= chars.length
    pending.hidden = Boolean(msg.found) || elapsed < TYPING_MS
    secs.textContent = seconds(msg.startedAt)
  })
  return el
}
