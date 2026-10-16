// [메인 기능] 단어 풀에서 겹치지 않게 단어를 뽑는다.

/**
 * @param {string[]} pool  한 카테고리의 단어 풀
 * @param {number} [count]  뽑을 개수 (기본 3)
 * @param {{ avoid?: string[], random?: () => number }} [options]
 *   avoid: 다시 뽑기일 때 방금 나온 단어. 풀에 여유가 있으면 이 단어들은 빼고 뽑는다.
 * @returns {string[]}
 */
export function drawWords(pool, count = 3, { avoid = [], random = Math.random } = {}) {
  const unique = [...new Set(pool)]
  if (unique.length < count) {
    throw new RangeError(`단어가 ${count}개보다 적어요 (${unique.length}개).`)
  }
  const avoidSet = new Set(avoid)
  const fresh = unique.filter(word => !avoidSet.has(word))
  const source = fresh.length >= count ? fresh : unique

  // 앞에서부터 count개만 섞는 Fisher-Yates
  const words = source.slice()
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (words.length - i))
    ;[words[i], words[j]] = [words[j], words[i]]
  }
  return words.slice(0, count)
}
