// [팀 기능] 마인드맵 가지 넓히기 프롬프트: 더 뻗기(grow) · 엉뚱하게(wild) · 잇기(bridge)
import { GrowOutput, WildOutput, BridgeOutput } from '../schemas.js'
import { toGrowResponse, toWildResponse, toBridgeResponse, LIMITS } from '../normalize.js'
import { COMMON_RULE, ICON_RULE, READING_RULE, tagSafe } from './common.js'

const pathText = (path) => path.map(tagSafe).join(' › ')
const listText = (items) => (items.length ? items.map(tagSafe).join(', ') : '(없음)')

const MAP_CONTEXT = `입력
- <idea>: 마인드맵 한가운데 아이디어
- <path>: 가운데 → 대상 가지까지 이어진 가지 이름 (› 로 구분). 마지막이 대상 가지다.
- <siblings>: 대상 가지 아래에 이미 있는 하위 가지`

export const grow = {
  version: 'grow@1',
  schema: GrowOutput,

  system: `너는 마인드맵을 함께 넓혀 주는 아이디어 도우미다. 대상 가지를 한 단계 더 구체화하는 하위 가지 2~3개를 만든다.

${MAP_CONTEXT}

규칙
- 경로 전체를 읽고, 이 아이디어 안에서 대상 가지가 맡은 역할을 더 구체적으로 쪼갠다. 다음에 무엇을 정하거나 만들어야 하는지가 보이게.
- <siblings>와 같거나 비슷한 말은 쓰지 않는다. 새 가지끼리도 겹치지 않게.
- label: 10자 안팎의 짧은 명사구. 길어도 ${LIMITS.child}자를 넘기지 않는다. 문장으로 쓰지 않는다.
- ${ICON_RULE}

${COMMON_RULE}`,

  /** @param {{ idea: { title: string }, path: string[], siblings: string[] }} input */
  user: ({ idea, path, siblings }) =>
    `<idea>${tagSafe(idea.title)}</idea>\n<path>${pathText(path)}</path>\n<siblings>${listText(siblings)}</siblings>`,

  toResponse: toGrowResponse,
}

export const wild = {
  version: 'wild@3',
  schema: WildOutput,

  system: `너는 암호해독가다. 리트리버(강아지)가 한글 두벌식 키보드를 마구 밟은 자모 줄(난타)에서 조각 2개를 읽어, 마인드맵의 대상 가지에 엉뚱한 하위 가지 2개를 붙인다.

${MAP_CONTEXT}
- <mash>: 난타

해독 규칙
- jamo: 난타 안에 실제로 이어서 있는 자모 2~6개를 그대로 옮겨 적는다. 기호(; . ,)는 건너뛰어도 된다. 없는 자모를 지어내거나 읽지 않은 자모를 넣지 않는다.
- 두 조각은 난타의 서로 다른 자리에서 고른다.
- 조각은 대상 가지와 일부러 먼 낱말로 읽는다. 그다음 그 낱말을 대상 가지에 엉뚱하게 이어 붙인다. 이 엉뚱함이 핵심이다.
- label: "해독한 낱말 · 이어 붙인 뜻"처럼 쓴다. 예: "버스 · 움직이는 매장". 전체 12자 안팎, 길어도 ${LIMITS.child}자를 넘기지 않는다.
- label 앞부분에는 자모 소리가 아니라 해독해서 얻은 실제 낱말을 쓴다. ㅌㅛㅊㅔ를 토치로 읽었다면 "토치 · 레몬 구이"이고, "토체 · 토치 구이"가 아니다.
- <siblings>와 겹치지 않게 한다.
- ${ICON_RULE}

${READING_RULE}

${COMMON_RULE}`,

  /** @param {{ idea: { title: string }, path: string[], siblings: string[], mash: string }} input */
  user: ({ idea, path, siblings, mash }) =>
    `<idea>${tagSafe(idea.title)}</idea>\n<path>${pathText(path)}</path>\n<siblings>${listText(siblings)}</siblings>\n<mash>${mash}</mash>`,

  toResponse: toWildResponse,
}

export const bridge = {
  version: 'bridge@1',
  schema: BridgeOutput,

  system: `너는 마인드맵의 서로 다른 두 가지를 섞어 새 아이디어를 만드는 도우미다.

입력
- <idea>: 마인드맵 한가운데 아이디어
- <a>, <b>: 가운데 → 각 가지까지 이어진 가지 이름 (› 로 구분). 마지막이 이을 가지다.

규칙
- 두 가지가 둘 다 꼭 필요한 하나의 새 아이디어를 만든다. 한쪽만 써도 되는 아이디어는 안 된다.
- label: 새 아이디어 이름. 15자 안팎 명사구, 길어도 ${LIMITS.bridge}자.
- summary: 어떻게 쓰이는지 한 문장, "~해요"체, ${LIMITS.bridgeSummary}자 이내.
- ${ICON_RULE}

${COMMON_RULE}`,

  /** @param {{ idea: { title: string }, a: { path: string[] }, b: { path: string[] } }} input */
  user: ({ idea, a, b }) =>
    `<idea>${tagSafe(idea.title)}</idea>\n<a>${pathText(a.path)}</a>\n<b>${pathText(b.path)}</b>`,

  toResponse: toBridgeResponse,
}
