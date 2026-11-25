// 화면 요소를 만드는 도구. innerHTML은 쓰지 않는다. 글자는 늘 textContent로 들어가서
// AI나 사용자가 쓴 글에 태그가 섞여 있어도 그대로 글자로만 보인다.
// 인라인 style 속성은 CSP가 막으므로 style은 el.style.setProperty로 넣는다.
import { ICON_PATHS } from '../../shared/icons.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

/**
 * HTML 요소를 만든다.
 * props: class(문자열·배열), style(객체), text, on<이벤트>(함수), 그 밖은 속성.
 * 값이 null·undefined·false면 그 속성은 건너뛴다.
 * @param {string} tag
 * @param {Record<string, any>} [props]
 * @param {...any} children 문자열·숫자·Node·배열
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag)
  applyProps(el, props)
  appendChildren(el, children)
  return el
}

/** SVG 요소를 만든다. 쓰는 법은 h와 같다. */
export function s(tag, props = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag)
  applyProps(el, props)
  appendChildren(el, children)
  return el
}

/**
 * shared/icons.js의 아이콘을 SVG로 만든다. 없는 이름이면 전구 아이콘을 쓴다.
 * @param {string} name
 * @param {{ size?: number, stroke?: number, className?: string }} [opts]
 */
export function icon(name, { size = 20, stroke = 1.8, className } = {}) {
  const d = ICON_PATHS[name] ?? ICON_PATHS.bulb
  return s('svg', {
    class: ['bb-icon', className],
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': stroke,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  }, s('path', { d }))
}

/** 요소의 style 값을 여러 개 바꾼다. 예: setStyle(el, { left: '10px' }) */
export function setStyle(el, styles) {
  for (const [name, value] of Object.entries(styles)) {
    if (value == null) el.style.removeProperty(name)
    else el.style.setProperty(name, String(value))
  }
}

/**
 * node가 화면에 붙어 있는 동안 ms마다 update를 부른다. (경과 초, 로딩 단계처럼 스스로 바뀌는 표시)
 * 화면에서 떨어지면 알아서 멈춘다. 2초 안에 한 번도 붙지 않아도 멈춘다.
 */
export function whileShown(node, update, ms = 100) {
  const born = Date.now()
  let seen = false
  const timer = setInterval(() => {
    if (node.isConnected) {
      seen = true
      update()
    } else if (seen || Date.now() - born > 2000) {
      clearInterval(timer)
    }
  }, ms)
  update()
}

function applyProps(el, props) {
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue
    if (key === 'class') {
      const cls = Array.isArray(value) ? value.filter(Boolean).join(' ') : value
      if (cls) el.setAttribute('class', cls)
    } else if (key === 'style') {
      setStyle(el, value)
    } else if (key === 'text') {
      el.textContent = String(value)
    } else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value)
    } else {
      el.setAttribute(key, value === true ? '' : String(value))
    }
  }
}

function appendChildren(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue
    el.append(child instanceof Node ? child : String(child))
  }
}
