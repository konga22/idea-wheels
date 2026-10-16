// 화면 위쪽에 잠깐 떴다 사라지는 안내 문구. 한 번에 하나만 보인다.
import { h } from '../core/dom.js'

let region = null
let timer = 0

/**
 * @param {string} message
 * @param {{ duration?: number }} [opts]
 */
export function toast(message, { duration = 2400 } = {}) {
  if (!region) {
    region = h('div', { class: 'bb-toast-region', role: 'status', 'aria-live': 'polite' })
    document.body.append(region)
  }
  clearTimeout(timer)
  region.replaceChildren(h('div', { class: 'bb-toast' }, message))
  timer = setTimeout(() => region.replaceChildren(), duration)
}
