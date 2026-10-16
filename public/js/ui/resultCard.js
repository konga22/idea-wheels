// 메인·팀이 같이 쓰는 메시지: 아이디어 결과 카드(result), 실패 안내(error)
// 버튼이 하는 일은 app.js가 흐름(main/team)에 맞게 넘겨준다.
import { h, icon } from '../core/dom.js'

/**
 * @param {{
 *   showMap: (msg: any) => void,
 *   save: (msg: any) => void,
 *   again: (msg: any) => void,
 *   retry: (msg: any) => void,
 * }} actions
 */
export function createResultViews(actions) {
  return {
    result(msg, state) {
      const random = msg.kind === 'random'
      return h('article', { class: 'bb-result', 'aria-label': '아이디어 결과' },
        h('div', { class: 'bb-result__head' },
          h('span', { class: 'bb-result__eyebrow' }, '아이디어'),
          h('span', { class: 'bb-result__tags' },
            msg.meta?.provider === 'mock' && h('span', { class: 'bb-tag bb-tag--mock', title: 'AI 대신 미리 써 둔 예시로 답했어요' }, '예시 응답'),
            h('span', { class: ['bb-tag', random ? 'bb-tag--random' : 'bb-tag--combo'] }, random ? '랜덤 아이디어' : '단어 조합'),
          ),
        ),
        h('h2', { class: 'bb-result__title' }, msg.idea.title),
        h('p', { class: 'bb-result__summary' }, msg.idea.summary),
        !msg.old && h('div', { class: 'bb-result__actions' },
          h('button', { type: 'button', class: 'bb-btn bb-btn--primary', onClick: () => actions.showMap(msg) },
            icon('chevronDown', { size: 18, stroke: 2.2 }), '마인드맵 보기'),
          h('button', {
            type: 'button',
            class: ['bb-round-btn', state.savedId && 'is-saved'],
            'aria-label': state.savedId ? '보관함에서 빼기' : '보관함에 저장',
            'aria-pressed': String(Boolean(state.savedId)),
            onClick: () => actions.save(msg),
          }, icon('bookmark', { size: 19, stroke: 1.9 })),
          h('button', {
            type: 'button',
            class: 'bb-round-btn',
            'aria-label': random ? '다시 해석하기' : '단어 다시 뽑기',
            title: random ? '다시 해석하기' : '단어 다시 뽑기',
            disabled: state.busy,
            onClick: () => actions.again(msg),
          }, icon('reroll', { size: 19, stroke: 1.9 })),
        ),
      )
    },

    error(msg, state) {
      return h('div', { class: 'bb-error', role: 'alert' },
        h('p', { class: 'bb-error__text' }, msg.text),
        msg.retryable && h('button', {
          type: 'button',
          class: 'bb-btn bb-btn--ghost bb-btn--small',
          disabled: state.busy,
          onClick: () => actions.retry(msg),
        }, icon('reroll', { size: 16, stroke: 1.9 }), '다시 시도'),
      )
    },
  }
}
