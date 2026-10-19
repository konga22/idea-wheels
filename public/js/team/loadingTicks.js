// [팀 기능] 랜덤 아이디어 로딩 문구. 해독은 15~20초 걸리기도 해서, 기다리는 동안 문구를 돌려 지루하지 않게 한다.
//   처음 잠깐: 두드리는 중 → 답을 기다리는 동안: 재치 있는 문구가 차례로 → 답이 오면: 엮는 중
// 순수 함수라서 node:test에서도 쓴다.

export const FIRST_TICK = '리트리버가 키보드 두드리는 중'
export const LAST_TICK = '찾은 조각으로 아이디어 엮는 중'
// 뒤로 갈수록 오래 기다린 사람에게 하는 말이다. 폰 화면 한 줄에 들어가게 20자 이내로 쓴다.
export const WAITING_TICKS = [
  'AI가 발자국을 읽는 중',
  '발도장 속 숨은 낱말 찾는 중',
  '국어사전 뒤적이는 중',
  '리트리버가 간식 달라고 조르는 중',
  '꼬리로 지운 글자 되살리는 중',
  '키보드에 묻은 털 터는 중',
  '돋보기로 발자국 살펴보는 중',
  '리트리버가 산책 갔다 오는 중',
  '좋은 아이디어는 원래 조금 늦어요',
  '오래 걸릴수록 더 엉뚱해져요',
]
// 문구 속 귀여운 낱말은 시작화면 명언처럼 빛난다. (.bb-glow)
export const GLOW_WORDS = ['리트리버', '발자국', '발도장', '국어사전', '간식', '꼬리', '털', '돋보기', '산책', '엉뚱']
const GLOW_RE = new RegExp(`(${GLOW_WORDS.join('|')})`)
export const TYPING_MS = 1100 // 처음 이만큼은 '두드리는 중'
export const WAITING_ROTATE_MS = 2800 // 기다리는 문구가 바뀌는 간격

/**
 * 지금 보여 줄 로딩 문구
 * @param {number} elapsed 시작하고 지난 시간(ms)
 * @param {boolean} found 답이 와서 찾은 조각이 나타나는 중인지
 */
export function tickFor(elapsed, found) {
  if (found) return LAST_TICK
  if (elapsed < TYPING_MS) return FIRST_TICK
  return WAITING_TICKS[Math.floor((elapsed - TYPING_MS) / WAITING_ROTATE_MS) % WAITING_TICKS.length]
}

/**
 * 문구를 [글, 빛나는지] 조각으로 나눈다. (ui/quotes.js의 parts와 같은 모양)
 * @param {string} tick
 * @returns {[string, boolean][]}
 */
export function glowParts(tick) {
  return tick.split(GLOW_RE).map((text, i) => [text, i % 2 === 1]).filter(([text]) => text)
}
