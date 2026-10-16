// AI 요청 관문. 한 번에 하나만 보내고, '멈추기'로 끊는다. (기술 스펙 4.3 전이 규칙)
// - 요청 중에 들어온 새 요청은 받지 않는다 (status 'busy').
// - 멈춘 뒤 늦게 온 응답은 버린다 (status 'stopped').

/**
 * @typedef {{ status: 'ok', value: any } | { status: 'error', error: any } | { status: 'stopped' } | { status: 'busy' }} GateResult
 */

/** @param {ReturnType<typeof import('./store.js').createStore>} store */
export function createAiGate(store) {
  /** @type {{ controller: AbortController } | null} */
  let current = null

  return {
    /**
     * patch(메시지 추가 등)와 busy: true를 한 번에 반영하고, task(signal)을 기다린다.
     * @param {object | ((state: any) => object)} patch
     * @param {(signal: AbortSignal) => Promise<any>} task
     * @returns {Promise<GateResult>}
     */
    async run(patch, task) {
      if (current || store.get().busy) return { status: 'busy' }
      const mine = { controller: new AbortController() }
      current = mine
      store.set((s) => ({ ...(typeof patch === 'function' ? patch(s) : patch), busy: true }))
      try {
        const value = await task(mine.controller.signal)
        return current === mine ? { status: 'ok', value } : { status: 'stopped' }
      } catch (error) {
        return current === mine && error?.code !== 'ABORTED' ? { status: 'error', error } : { status: 'stopped' }
      } finally {
        if (current === mine) {
          current = null
          store.set({ busy: false })
        }
      }
    },

    /** 진행 중인 요청을 끊는다. 끊은 게 있으면 true */
    stop() {
      if (!current) return false
      current.controller.abort()
      current = null
      store.set({ busy: false })
      return true
    },
  }
}

/** ms만큼 기다린다. signal이 끊기면 바로 끝낸다. */
export function wait(ms, signal) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      resolve()
    }, { once: true })
  })
}
