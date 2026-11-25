// [메인 기능] 카테고리별 단어 풀 (public/data/words.json)

/**
 * words.json 내용으로 단어장을 만든다. 순수 함수라서 node:test에서도 쓴다.
 * @param {{ categories: { id: string, name: string, words: string[] }[] }} data
 */
export function createWordBook(data) {
  const categories = data.categories.map((c) => ({ id: c.id, name: c.name, words: [...new Set(c.words)] }))
  const all = [...new Set(categories.flatMap((c) => c.words))]

  return {
    /** 분야 칩에 쓰는 목록 */
    categories: categories.map(({ id, name }) => ({ id, name })),

    /** 분야 단어 풀. 모르는 분야(null 포함)면 모든 분야 단어를 합친 풀 */
    pool(id) {
      return categories.find((c) => c.id === id)?.words ?? all
    },

    /** 분야 id → 이름 */
    nameOf(id) {
      return categories.find((c) => c.id === id)?.name ?? null
    },

    /**
     * 사용자가 직접 적은 분야를 아는 분야와 맞춰 본다. '음식', '음식개발', '음식 개발' 모두 음식 개발이다.
     * @returns {{ id: string, name: string } | null}
     */
    match(text) {
      const typed = squash(text)
      if (typed.length < 2) return null
      const hit = categories.find((c) => squash(c.name) === typed || squash(c.name).startsWith(typed) || c.id === typed)
      return hit ? { id: hit.id, name: hit.name } : null
    },
  }
}

const squash = (text) => String(text).replace(/\s+/g, '').toLowerCase()

let loading = null

/** 브라우저에서 words.json을 한 번만 불러온다. */
export function loadWordBook() {
  loading ??= fetch(new URL('../../data/words.json', import.meta.url))
    .then((res) => {
      if (!res.ok) throw new Error(`words.json ${res.status}`)
      return res.json()
    })
    .then(createWordBook)
    .catch((err) => {
      loading = null // 다음에 다시 시도할 수 있게
      throw err
    })
  return loading
}
