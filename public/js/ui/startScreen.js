// 시작화면: 인사말, 모드 카드 두 개(단어 조합 · 랜덤 아이디어), 명언
import { h, icon } from '../core/dom.js'
import { QUOTES, quoteNodes, fitOneLine } from './quotes.js'

/**
 * @param {ReturnType<typeof import('../core/store.js').createStore>} store
 * @param {{ onPick: (mode: 'combo' | 'random') => void }} handlers
 */
export function createStartScreen(store, { onPick }) {
  const badge = h('span', { class: 'bb-badge', title: 'AI 키가 없어서 미리 만든 예시로 답해요', hidden: true }, '예시 응답 모드')

  const randomTitle = h('span', { class: 'bb-mode__title' }, '랜덤 아이디어')
  const randomText = h('span', { class: 'bb-mode__text' }, randomTitle)
  let quoteLine = null

  const el = h('main', { class: 'bb-column bb-start' },
    h('div', { class: 'bb-greeting' },
      badge,
      h('h1', {}, '어떤 아이디어를', h('br'), '떠올려 볼까요?'),
      h('p', {}, '단어를 뽑아 섞거나, 주제만 적어도 돼요.'),
    ),
    h('div', { class: 'bb-modes' },
      modeCard('combo', 'dice', () => onPick('combo'),
        h('span', { class: 'bb-mode__text' },
          h('span', { class: 'bb-mode__title' }, '단어 조합'),
          h('span', { class: 'bb-mode__desc' }, '분야를 고르면 단어 3개를 뽑아 섞어 줘요'),
        ),
      ),
      modeCard('random', 'scatter', () => onPick('random'), randomText),
    ),
  )

  function renderQuote(index) {
    const { line, by } = quoteNodes(QUOTES[index])
    quoteLine = line
    randomText.replaceChildren(randomTitle, line, by ?? '')
    fitQuote()
  }

  function fitQuote() {
    if (quoteLine?.isConnected) fitOneLine(quoteLine)
  }

  function render(state, prev) {
    badge.hidden = state.provider !== 'mock'
    if (!prev || state.quoteIdx !== prev.quoteIdx) renderQuote(state.quoteIdx)
  }

  render(store.get())
  store.subscribe(render)
  window.addEventListener('resize', fitQuote)
  // 웹폰트가 늦게 오면 글자 폭이 바뀌므로 다시 맞춘다.
  document.fonts?.ready.then(fitQuote)

  return { el, fitQuote }
}

function modeCard(mode, tileIcon, onClick, text) {
  return h('button', { type: 'button', class: ['bb-mode', `bb-mode--${mode}`], onClick },
    h('span', { class: 'bb-mode__tile' }, icon(tileIcon, { size: 22 })),
    text,
    icon('chevronRight', { size: 18, stroke: 2, className: 'bb-mode__chevron' }),
  )
}
