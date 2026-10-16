// 아주 작은 상태 저장소. set으로 바꾸면 subscribe한 함수가 모두 불린다.

/**
 * @template {object} S
 * @param {S} initial
 */
export function createStore(initial) {
  let state = initial
  const listeners = new Set()

  return {
    /** @returns {S} */
    get: () => state,

    /** @param {Partial<S> | ((state: S) => Partial<S>)} patch */
    set(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch
      const prev = state
      state = { ...state, ...next }
      for (const listener of listeners) listener(state, prev)
    },

    /**
     * @param {(state: S, prev: S) => void} listener
     * @returns {() => void} 구독 끊기
     */
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
