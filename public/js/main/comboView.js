// [메인 기능] 단어 조합 메시지 그리기: 분야 칩(cats), 단어 카드(words), 섞는 중(think)
import { h, icon, whileShown } from '../core/dom.js'
import { seconds } from '../core/format.js'
import { wordsIntro } from './comboState.js'

/**
 * @param {{
 *   pickCategory: (msgId: string, category: { id: string, name: string }) => void,
 *   reroll: (msgId: string, startedAt: number) => void,
 *   create: (msgId: string) => void,
 * }} actions
 */
export function createComboViews(actions) {
  return {
    cats(msg, state) {
      const closed = Boolean(msg.picked) || state.busy
      return h('div', { class: 'bb-ai' },
        h('p', { class: 'bb-ai-text' }, msg.text),
        h('div', { class: 'bb-choices' },
          msg.options.map((category) => {
            const picked = msg.picked === category.id
            return h('button', {
              type: 'button',
              class: ['bb-choice', 'bb-choice--combo'],
              'aria-pressed': String(picked),
              disabled: closed,
              'data-focus-key': `cat-${category.id}`,
              onClick: () => actions.pickCategory(msg.id, category),
            }, picked && icon('check', { size: 16, stroke: 2.2 }), category.name)
          }),
        ),
      )
    },

    words(msg, state) {
      const locked = msg.locked || state.busy
      return h('div', { class: 'bb-ai' },
        h('p', { class: 'bb-ai-text' }, wordsIntro(msg)),
        h('div', { class: 'bb-words' },
          h('ol', { class: 'bb-words__grid', 'aria-label': '뽑은 단어' },
            msg.words.map((word, i) =>
              h('li', { class: 'bb-word' },
                h('span', { class: 'bb-word__n', 'aria-hidden': 'true' }, `0${i + 1}`),
                h('span', { class: 'bb-word__w' }, word),
              ),
            ),
          ),
          h('div', { class: ['bb-words__actions', locked && 'is-locked'] },
            h('button', {
              type: 'button',
              class: 'bb-btn bb-btn--ghost',
              disabled: locked,
              'data-focus-key': 'reroll',
              onClick: (e) => actions.reroll(msg.id, e.timeStamp),
            }, icon('reroll', { size: 18, stroke: 1.9 }), '다시 뽑기'),
            h('button', {
              type: 'button',
              class: 'bb-btn bb-btn--primary',
              disabled: locked,
              'data-focus-key': 'create',
              onClick: () => actions.create(msg.id),
            }, icon('create', { size: 18, stroke: 1.9 }), '창조'),
          ),
        ),
        !locked && h('p', { class: 'bb-hint' }, '마음에 들 때까지 다시 뽑아도 돼요.'),
      )
    },

    think(msg) {
      const secs = h('span', { class: 'bb-loading__secs' })
      const [a, b, c] = msg.words
      const el = h('div', { class: 'bb-loading', role: 'status' },
        h('div', { class: 'bb-loading__head' }, h('span', { class: 'bb-loading__title' }, '세 단어를 섞는 중'), secs),
        h('div', { class: 'bb-mix', 'aria-hidden': 'true' },
          h('span', { class: 'bb-mix__word bb-mix__word--l' }, a),
          h('span', { class: 'bb-mix__word bb-mix__word--c' }, b),
          h('span', { class: 'bb-mix__word bb-mix__word--r' }, c),
        ),
      )
      whileShown(el, () => { secs.textContent = seconds(msg.startedAt) })
      return el
    },
  }
}
