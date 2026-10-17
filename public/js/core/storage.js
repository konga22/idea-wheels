// localStorage 도구. 모든 키 앞에 bb.v1. 을 붙인다.
// 사생활 보호 창이거나 용량이 꽉 차면 저장이 실패할 수 있다. 그때 앱이 멈추지 않도록
// 읽기는 기본값을, 쓰기는 false를 돌려준다. 실패를 알릴지는 부르는 쪽이 정한다.

let PREFIX = 'bb.v1.'

/** 발표 페이지(/slides)의 앱 화면은 진짜 보관함 · 대화를 건드리지 않게 bb.demo.v1. 을 쓴다. (js/demo/) */
export function setStoragePrefix(prefix) {
  PREFIX = prefix
}

/**
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

/** @returns {boolean} 저장에 성공했는지 */
export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function remove(key) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    // 지울 수 없으면 그대로 둔다.
  }
}
