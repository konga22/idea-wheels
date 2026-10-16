// [팀 기능] 난타: 리트리버가 한글 두벌식 키보드를 마구 밟은 자모 줄.
// 브라우저가 만들고(makeMash), 서버는 글자 종류와 길이만 검사한다(isValidMash). (기술 스펙 5.4)

// 두벌식 자판에서 Shift 없이 누르는 키. 리트리버 발도장 자판도 이 순서로 그린다.
export const KEY_ROWS = ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ']
export const CONSONANTS = 'ㅂㅈㄷㄱㅅㅁㄴㅇㄹㅎㅋㅌㅊㅍ'
export const VOWELS = 'ㅛㅕㅑㅐㅔㅗㅓㅏㅣㅠㅜㅡ'
export const NOISE = ';.,'
export const MASH_MIN = 8
export const MASH_MAX = 40

const ALLOWED = new Set([...CONSONANTS, ...VOWELS, ...NOISE])

/** 서버 입력 검사: 길이 8~40, 두벌식 자모와 ; . , 만 */
export function isValidMash(mash) {
  if (typeof mash !== 'string') return false
  const chars = [...mash]
  return chars.length >= MASH_MIN && chars.length <= MASH_MAX && chars.every((ch) => ALLOWED.has(ch))
}

/** 기호와 공백을 뺀 자모만 남긴다. 해독 조각을 대조할 때 쓴다. */
export function stripNoise(text) {
  return String(text).replace(/[;.,\s]/g, '')
}

/**
 * AI가 찾았다는 조각(jamo)이 난타 안에 이어서 있는지. 기호는 빼고 비교한다. (기술 스펙 6.5)
 * 두 글자보다 짧으면 우연히 맞기 쉬워서 인정하지 않는다.
 */
export function mashContains(mash, jamo) {
  const piece = stripNoise(jamo)
  return piece.length >= 2 && stripNoise(mash).includes(piece)
}

/**
 * 난타를 만든다. 완전히 아무 키나 섞으면 읽을 거리가 없어서, 리트리버가 걷듯이
 * 자음·모음이 번갈아 나오는 덩어리 4개를 기호와 엉뚱한 키 사이에 흩뿌린다.
 * 어떤 덩어리가 나올지는 매번 무작위다.
 * @param {() => number} [random]
 */
export function makeMash(random = Math.random) {
  const pick = (chars) => chars[Math.floor(random() * chars.length)]
  const noise = () => {
    let out = ''
    const count = 1 + Math.floor(random() * 2)
    for (let i = 0; i < count; i++) out += random() < 0.7 ? pick(NOISE) : pick(CONSONANTS)
    return out
  }

  let mash = noise()
  for (let run = 0; run < 4; run++) {
    const syllables = 1 + Math.floor(random() * 2)
    for (let s = 0; s < syllables; s++) {
      mash += pick(CONSONANTS) + pick(VOWELS)
      if (random() < 0.3) mash += pick(CONSONANTS)
    }
    mash += noise()
  }
  return [...mash].slice(0, MASH_MAX).join('')
}

/**
 * 조각(jamo)이 난타의 어느 글자들인지 (기호를 건너뛴 원래 자리 번호). 발표 모드가 그 글자를 칠한다.
 * 난타 안에 없으면 null.
 * @returns {number[] | null}
 */
export function locateJamo(mash, jamo) {
  const piece = [...stripNoise(jamo)]
  if (piece.length < 2) return null
  const chars = [...String(mash)]
  const kept = []
  chars.forEach((ch, i) => {
    if (!NOISE.includes(ch) && ch.trim()) kept.push(i)
  })
  const flat = kept.map((i) => chars[i]).join('')
  const found = flat.indexOf(piece.join(''))
  if (found < 0) return null
  const at = [...flat.slice(0, found)].length
  return kept.slice(at, at + piece.length)
}
