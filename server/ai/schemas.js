// zod 스키마 두 종류
// 1) API 요청 검사 (브라우저 → 서버)
// 2) AI 출력 형식 (Claude 구조화 출력). API 응답 모양과 다르다. 서버가 normalize.js로 API 응답 모양으로 바꾼다.
//    글자 수 제한은 스키마에 넣지 않는다. 넣으면 조금만 넘어도 응답 전체가 실패하므로, 프롬프트로 부탁하고 서버가 자른다.
import { z } from 'zod'

// ── 1) API 요청 ──────────────────────────────────────────

export const ComboRequest = z.strictObject({
  category: z.string().trim().min(1).max(20),
  words: z.array(z.string().trim().min(1).max(12)).length(3),
})

/** 난타 글자 검사는 MASH_INVALID로 따로 알려 주려고 여기서는 문자열인지만 본다. */
export const RandomRequest = z.strictObject({
  topic: z.string().trim().min(1).max(30),
  mash: z.string(),
})

// ── 2) AI 출력 ──────────────────────────────────────────

// 아이콘은 enum으로 두지 않는다. SDK가 긴 enum을 제약 대신 설명으로 옮기고 받은 뒤에 zod로만 검사해서,
// 목록에 없는 이름이 하나만 나와도 응답 전체가 실패하기 때문이다. 목록은 프롬프트에 주고, 틀리면 서버가 bulb로 바꾼다.
const Icon = z.string()
const Labels = z.array(z.string())

const Idea = z.object({
  title: z.string(),
  summary: z.string(),
  rootLabel: z.string(),
})

// word: 이 가지가 맡은 입력 단어를 AI가 다시 적는다. 서버는 이걸로 단어와 가지를 짝 맞춘다.
// (순서만 믿으면 모델이 word1에 둘째 단어 설명을 넣었을 때 가지가 뒤바뀐다)
const WordBranch = z.object({ word: z.string(), icon: Icon, children: Labels })
const Aspect = z.object({ children: Labels })

/** 단어 조합: 단어 가지 이름은 단어 그대로 쓰므로 AI는 아이콘과 하위 가지만 낸다. */
export const ComboOutput = z.object({
  idea: Idea,
  word1: WordBranch,
  word2: WordBranch,
  word3: WordBranch,
  grow: Aspect,
  who: Aspect,
})

const Fragment = z.object({
  jamo: z.string(),
  label: z.string(),
  icon: Icon,
  children: Labels,
})

/** 난반사 해독: 조각을 먼저 찾고 → 아이디어로 엮는다. 필드 순서가 곧 생각 순서다. */
export const DecodeOutput = z.object({
  fragment1: Fragment,
  fragment2: Fragment,
  fragment3: Fragment,
  idea: Idea,
  grow: Aspect,
  who: Aspect,
})

// ── 3) 가지 넓히기 (팀 기능 v0.2) ─────────────────────────

const NodeLabel = z.string().trim().min(1).max(30)
const Path = z.array(NodeLabel).min(1).max(6) // 루트 → 대상 가지
const IdeaRef = z.strictObject({ title: z.string().trim().min(1).max(60) })

/** 더 뻗기: 대상 가지 아래에 하위 가지 2~3개 */
export const GrowRequest = z.strictObject({
  idea: IdeaRef,
  path: Path,
  siblings: z.array(NodeLabel).max(12), // 대상 가지에 이미 있는 하위 가지
})

/** 엉뚱하게: 난타를 해독해 대상 가지와 먼 하위 가지 2개 */
export const WildRequest = GrowRequest.extend({ mash: z.string() })

/** 잇기: 두 가지를 섞은 새 아이디어 1개 */
export const BridgeRequest = z.strictObject({
  idea: IdeaRef,
  a: z.strictObject({ path: Path }),
  b: z.strictObject({ path: Path }),
})

export const GrowOutput = z.object({
  children: z.array(z.object({ label: z.string(), icon: Icon })),
})

export const WildOutput = z.object({
  pieces: z.array(z.object({ jamo: z.string(), label: z.string(), icon: Icon })),
})

export const BridgeOutput = z.object({
  label: z.string(),
  summary: z.string(),
  icon: Icon,
})
