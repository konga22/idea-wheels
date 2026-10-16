// [메인 기능] 단어 조합: 분야 + 단어 3개 → 아이디어 1개 + 마인드맵 씨앗
import { ComboOutput } from '../schemas.js'
import { toComboResponse } from '../normalize.js'
import { BRANCH_RULE, COMMON_RULE, ICON_RULE, IDEA_RULE, tagSafe } from './common.js'

export const combo = {
  version: 'combo@2',
  schema: ComboOutput,

  system: `너는 아이디어 발상 도우미다. 사용자가 고른 분야와 무작위로 뽑힌 단어 3개를 받아, 세 단어를 모두 살린 구체적인 아이디어 1개를 만든다.

해야 할 일
- 세 단어가 모두 아이디어의 핵심 재료로 들어가야 한다. 한 단어라도 장식으로만 쓰거나 빼면 안 된다.
- 분야에 맞는 결과물을 만든다. 음식 개발이면 먹을거리, 프로그램 개발이면 앱이나 서비스, 공모전 주제면 캠페인이나 제안처럼.
- 분야가 목록에 없는 말이면 그 말에 맞는 결과물을 만든다.

${IDEA_RULE}

단어 가지
- word1, word2, word3은 입력 단어 순서와 같다. 각 가지의 word에는 그 가지가 맡은 입력 단어를 글자 그대로 적는다.
- 각 단어 가지의 children은 그 단어가 이 아이디어에서 맡는 역할을 구체화한 하위 가지다. word1은 3개, word2와 word3은 2개.
- ${ICON_RULE}

${BRANCH_RULE}

${COMMON_RULE}`,

  /** @param {{ category: string, words: string[] }} input */
  user: ({ category, words }) =>
    `<category>${tagSafe(category)}</category>\n<words>${words.map(tagSafe).join(', ')}</words>`,

  toResponse: toComboResponse,
}
