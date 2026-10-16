// [팀 기능] 마인드맵을 PNG로 내려받는다. (기술 스펙 8.2)
// SVG를 화면 밖에 한 번 더 그려서 CSS가 입힌 색을 속성으로 옮겨 적고 → 문자열 → Image → canvas(2배) → PNG.
// 그림 파일 안에서는 웹폰트를 못 쓰므로 기기 기본 글꼴로 그려진다. (스펙 8.2 미해결 결정의 권장안)
import { s } from '../../core/dom.js'
import { visibleIds } from './model.js'
import { boundsOf } from './layout.js'
import { drawMap, measure } from './render.js'

const PAD = 40
const SCALE = 2
const MAX_SIDE = 4096 // canvas가 너무 커지지 않게

// SVG 파일 안에 옮겨 적을 CSS 속성
const PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'filter', 'font-size', 'font-weight', 'font-family', 'text-anchor']

/**
 * @param {any} map
 * @param {{ title: string, presenter?: boolean }} options
 */
export async function exportPng(map, { title, presenter = false }) {
  const bounds = boundsOf(map, visibleIds(map), measure)
  if (!bounds) return
  const x = bounds.x0 - PAD
  const y = bounds.y0 - PAD
  const w = bounds.x1 - bounds.x0 + PAD * 2
  const h = bounds.y1 - bounds.y0 + PAD * 2

  // 화면 밖에 그려서 CSS 변수(라이트/다크 색)가 풀린 값을 읽는다.
  const ground = getComputedStyle(document.body).backgroundColor
  const svg = s('svg', { class: 'bb-map__svg bb-export', width: w, height: h, viewBox: `${x} ${y} ${w} ${h}` },
    s('rect', { x, y, width: w, height: h, fill: ground }),
    drawMap(map, { fresh: new Set(), presenter }),
  )
  const host = document.createElement('div')
  host.className = 'bb-export-host'
  host.append(svg)
  document.querySelector('.bb-map')?.append(host)
  try {
    inlineStyles(svg)
    const markup = new XMLSerializer().serializeToString(svg)
    const blob = await rasterize(markup, w, h)
    download(blob, `보조바퀴-${title.replace(/[\\/:*?"<>|]/g, '').slice(0, 30) || '마인드맵'}.png`)
  } finally {
    host.remove()
  }
}

function inlineStyles(svg) {
  // 먼저 모든 요소의 색을 다 읽고, 그다음에 클래스를 지운다.
  // (읽으면서 지우면 부모 클래스가 사라져 자식에게 CSS 규칙이 안 맞는다)
  const els = [...svg.querySelectorAll('*')]
  const styles = els.map((el) => {
    const computed = getComputedStyle(el)
    return PROPS.map((prop) => [prop, computed.getPropertyValue(prop)])
  })
  els.forEach((el, i) => {
    for (const [prop, value] of styles[i]) {
      if ((value && value !== 'none') || prop === 'fill' || prop === 'stroke') el.setAttribute(prop, value)
    }
    for (const attr of ['class', 'style', 'role', 'tabindex', 'aria-pressed', 'aria-label', 'data-node', 'data-depth']) el.removeAttribute(attr)
  })
}

function rasterize(markup, w, h) {
  const scale = Math.min(SCALE, MAX_SIDE / Math.max(w, h))
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      const ctx = canvas.getContext('2d')
      ctx.scale(scale, scale)
      ctx.drawImage(img, 0, 0, w, h)
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG를 만들지 못했어요'))), 'image/png')
    }
    img.onerror = () => reject(new Error('그림을 읽지 못했어요'))
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  })
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
