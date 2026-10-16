// 아래쪽 입력창: 글 입력, 모드 칩(단어 조합 · 랜덤 아이디어), 보내기 버튼 (AI가 만드는 중에는 멈추기 버튼)
import { h, s, icon } from '../core/dom.js'

const PLACEHOLDER = {
  combo: '분야를 직접 적어도 돼요',
  random: '주제를 적어 주세요',
}
const TOPIC_MAX = 30

/**
 * @param {ReturnType<typeof import('../core/store.js').createStore>} store
 * @param {{ onSubmit: (text: string) => void, onChip: (mode: 'combo' | 'random') => void, onStop: () => void }} handlers
 */
export function createComposer(store, { onSubmit, onChip, onStop }) {
  const input = h('input', {
    id: 'bb-q',
    class: 'bb-composer__input',
    type: 'text',
    autocomplete: 'off',
    enterkeyhint: 'send',
    maxlength: TOPIC_MAX,
  })
  const comboChip = chip('combo', 'dice', '단어 조합', () => onChip('combo'))
  const randomChip = chip('random', 'scatter', '랜덤 아이디어', () => onChip('random'))
  const send = h('button', { type: 'submit', class: 'bb-send', 'aria-label': '보내기' }, icon('send', { stroke: 2 }))
  const stop = h('button', { type: 'button', class: 'bb-send', 'aria-label': '만들기 멈추기', hidden: true, onClick: () => onStop() },
    s('svg', { width: 14, height: 14, viewBox: '0 0 14 14', 'aria-hidden': 'true' },
      s('rect', { x: 1, y: 1, width: 12, height: 12, rx: 2.5, fill: 'currentColor' })),
  )

  const el = h('form', { class: 'bb-composer', onSubmit: (e) => { e.preventDefault(); submit() } },
    h('label', { for: 'bb-q', class: 'visually-hidden' }, '메시지 입력'),
    input,
    h('div', { class: 'bb-composer__row' }, comboChip, randomChip, send, stop),
  )

  input.addEventListener('input', () => store.set({ draft: input.value }))
  // 한글 조합 중에 누른 Enter는 글자를 확정하는 키라서 보내지 않는다.
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return
    e.preventDefault()
    submit()
  })

  function submit() {
    const text = input.value.trim()
    if (text) onSubmit(text)
  }

  function render(state) {
    if (input.value !== state.draft) input.value = state.draft
    input.placeholder = PLACEHOLDER[state.mode] ?? '무엇이든 적어 보세요'
    comboChip.setAttribute('aria-pressed', String(state.mode === 'combo'))
    randomChip.setAttribute('aria-pressed', String(state.mode === 'random'))
    send.disabled = !state.draft.trim()
    // 멈추기 버튼이 사라질 때 포커스가 갈 곳을 잃지 않게 입력창으로 옮긴다.
    const stopFocused = document.activeElement === stop
    send.hidden = state.busy
    stop.hidden = !state.busy
    if (stopFocused && !state.busy) input.focus()
  }

  render(store.get())
  store.subscribe(render)

  return { el, focus: () => input.focus() }
}

function chip(mode, iconName, label, onClick) {
  return h('button', { type: 'button', class: ['bb-chip', `bb-chip--${mode}`], 'aria-pressed': 'false', onClick },
    icon(iconName, { size: 18 }),
    label,
  )
}
