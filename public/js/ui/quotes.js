// 시작화면 '랜덤 아이디어' 카드 밑에 들어가는 명언.
// parts는 [글, 빛나는지] 쌍이다. by가 있으면 다음 줄에 출처를 단다.
import { h, setStyle } from '../core/dom.js'

export const QUOTES = [
  { parts: [['아이디어', true], ['는 ', false], ['엉뚱한 것', true], ['에서 온다', false]] },
  { parts: [['창의력', true], ['은 그저 ', false], ['연결', true], ['하는 것', false]], by: '스티브 잡스' },
  { parts: [['아이디어', true], ['는 낡은 요소의 ', false], ['새로운 조합', true]], by: '제임스 웹 영' },
  { parts: [['엉뚱한 질문', true], ['이 ', false], ['새로운 답', true], ['을 부른다', false]] },
]

/**
 * 명언 한 줄과 출처 줄을 만든다.
 * @param {{ parts: [string, boolean][], by?: string }} quote
 */
export function quoteNodes(quote) {
  const line = h('span', { class: 'bb-quote' },
    '“',
    quote.parts.map(([text, glow]) => (glow ? h('span', { class: 'bb-glow' }, text) : text)),
    '”',
  )
  const by = quote.by ? h('span', { class: 'bb-quote__by' }, `— ${quote.by}`) : null
  return { line, by }
}

/**
 * 글이 한 줄에 다 들어갈 때까지 글자 크기를 0.5px씩 줄인다. min까지 줄여도 넘치면 말줄임표가 붙는다.
 * 요소가 화면에 붙은 뒤에 불러야 한다.
 */
export function fitOneLine(el, { max = 13.5, min = 11.5 } = {}) {
  let size = max
  setStyle(el, { 'font-size': `${size}px` })
  while (size > min && el.scrollWidth > el.clientWidth) {
    size -= 0.5
    setStyle(el, { 'font-size': `${size}px` })
  }
}
