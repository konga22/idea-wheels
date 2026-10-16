// AI 출력 → API 응답 모양으로 바꾸면서 다시 검사한다. (기술 스펙 6.5)
// 1. 글자 수를 넘으면 자르고 … 를 붙인다.
// 2. 모르는 아이콘 이름은 bulb로 바꾼다.
// 3. 형제 가지끼리 이름이 같으면 뺀다. 2개보다 적게 남으면 AI_BAD_OUTPUT.
// 4. 단어 조합 가지는 AI가 적은 word로 입력 단어와 짝을 맞추고, 앱이 정해 둔 단어 아이콘을 쓴다.
// (5. 조각 자모 대조는 난타를 아는 라우트가 한다. routes/team.js)
import { AppError } from '../lib/errors.js'
import { AI_ICON_NAMES, WORD_ICON } from '../../shared/icons.js'
import { stripNoise } from '../../shared/mash.js'

export const LIMITS = { title: 40, summary: 120, rootLabel: 14, branch: 12, child: 16, jamo: 8, bridge: 20, bridgeSummary: 80 }

const ICONS = new Set(AI_ICON_NAMES)

/** 공백을 정리하고, max자를 넘으면 max-1자 + … 로 자른다. (한글 한 글자 = 1자) */
export function clip(text, max) {
  const chars = [...String(text ?? '').trim().replace(/\s+/g, ' ')]
  return chars.length > max ? `${chars.slice(0, max - 1).join('').trimEnd()}…` : chars.join('')
}

export function iconOr(name, fallback = 'bulb') {
  return ICONS.has(name) ? name : fallback
}

/** 하위 가지 이름을 다듬어 want개까지 고른다. */
export function cleanChildren(labels, want) {
  const seen = new Set()
  const children = []
  for (const raw of labels ?? []) {
    const label = clip(raw, LIMITS.child)
    if (!label || seen.has(label)) continue
    seen.add(label)
    children.push({ label })
    if (children.length === want) break
  }
  if (children.length < 2) throw new AppError('AI_BAD_OUTPUT', { message: '하위 가지가 모자라요.' })
  return children
}

export function cleanIdea(idea) {
  const out = {
    title: clip(idea?.title, LIMITS.title),
    summary: clip(idea?.summary, LIMITS.summary),
    rootLabel: clip(idea?.rootLabel, LIMITS.rootLabel),
  }
  if (!out.title || !out.rootLabel) throw new AppError('AI_BAD_OUTPUT', { message: '아이디어 제목이 비었어요.' })
  return out
}

const squash = (text) => String(text ?? '').replace(/\s+/g, '')

/**
 * 단어 가지를 입력 단어 순서로 다시 놓는다. AI가 적은 word가 같은 가지를 고르고,
 * 짝이 없는 단어는 같은 자리(그 자리도 쓰였으면 남은 첫 가지)를 쓴다.
 * @template {{ word?: string }} B
 * @param {B[]} branches AI가 낸 word1, word2, word3
 * @param {string[]} words 입력 단어
 * @returns {B[]}
 */
export function alignWordBranches(branches, words) {
  const used = new Set()
  const take = (i) => {
    used.add(i)
    return branches[i]
  }
  const aligned = words.map((word) => {
    const i = branches.findIndex((b, k) => !used.has(k) && squash(b.word) === squash(word))
    return i >= 0 ? take(i) : null
  })
  return aligned.map((branch, i) => {
    if (branch) return branch
    const rest = used.has(i) ? branches.findIndex((_, k) => !used.has(k)) : i
    return take(rest)
  })
}

const aspect = (label, icon, out) => ({ kind: 'aspect', label, icon, children: cleanChildren(out.children, 2) })

/**
 * 슬롯 순서는 고정: [1번, 2번, '더 키워 보기', '누가 쓰나', 3번]. 첫 가지만 하위 가지 3개.
 * @param {import('zod').infer<typeof import('./schemas.js').ComboOutput>} out
 * @param {{ category: string, words: string[] }} input
 */
export function toComboResponse(out, { words }) {
  const [b1, b2, b3] = alignWordBranches([out.word1, out.word2, out.word3], words)
  const word = (label, branch, want) => ({
    kind: 'word',
    label: clip(label, LIMITS.branch),
    // words.json 단어는 앱이 정해 둔 아이콘을 쓴다. 그 밖의 말(직접 적은 분야 등)만 AI가 고른 아이콘을 쓴다.
    icon: WORD_ICON[label] ?? iconOr(branch.icon),
    children: cleanChildren(branch.children, want),
  })
  return {
    idea: cleanIdea(out.idea),
    seed: {
      branches: [
        word(words[0], b1, 3),
        word(words[1], b2, 2),
        aspect('더 키워 보기', 'bulb', out.grow),
        aspect('누가 쓰나', 'users', out.who),
        word(words[2], b3, 2),
      ],
    },
  }
}

/** @param {import('zod').infer<typeof import('./schemas.js').DecodeOutput>} out */
export function toDecodeResponse(out) {
  const frags = [out.fragment1, out.fragment2, out.fragment3].map((f) => ({
    jamo: clip(stripNoise(f.jamo), LIMITS.jamo),
    label: clip(f.label, LIMITS.branch),
    icon: iconOr(f.icon),
    children: f.children,
  }))
  if (frags.some((f) => !f.jamo || !f.label)) throw new AppError('AI_BAD_OUTPUT', { message: '해독 조각이 비었어요.' })
  const frag = (f, want) => ({ kind: 'frag', label: f.label, icon: f.icon, jamo: f.jamo, children: cleanChildren(f.children, want) })
  return {
    fragments: frags.map(({ jamo, label }) => ({ jamo, label })),
    idea: cleanIdea(out.idea),
    seed: {
      branches: [
        frag(frags[0], 3),
        frag(frags[1], 2),
        aspect('더 키워 보기', 'bulb', out.grow),
        aspect('누가 쓰나', 'users', out.who),
        frag(frags[2], 2),
      ],
    },
  }
}

/**
 * 더 뻗기: 이미 있는 하위 가지와 겹치지 않는 2~3개
 * @param {{ children: { label: string, icon: string }[] }} out
 * @param {{ siblings: string[] }} input
 */
export function toGrowResponse(out, { siblings }) {
  const children = freshLabels(out.children, siblings, 3).map((c) => ({ label: c.label, icon: iconOr(c.icon) }))
  if (children.length < 2) throw new AppError('AI_BAD_OUTPUT', { message: '새 가지가 모자라요.' })
  return { children }
}

/**
 * 엉뚱하게: 난타에서 읽은 조각 2개. 자모 대조(verified)는 라우트가 한다.
 * @param {{ pieces: { jamo: string, label: string, icon: string }[] }} out
 * @param {{ siblings: string[] }} input
 */
export function toWildResponse(out, { siblings }) {
  // 자모가 빈 조각은 먼저 버린다. (나중에 버리면 쓸 수 있는 셋째 조각을 놓친다)
  const pieces = (out.pieces ?? [])
    .map((p) => ({ ...p, jamo: clip(stripNoise(p.jamo), LIMITS.jamo) }))
    .filter((p) => p.jamo)
  const children = freshLabels(pieces, siblings, 2).map((p) => ({ label: p.label, icon: iconOr(p.icon), jamo: p.jamo }))
  if (children.length < 2) throw new AppError('AI_BAD_OUTPUT', { message: '해독 조각이 모자라요.' })
  return { children }
}

/** 잇기: 두 가지를 섞은 아이디어 한 줄 */
export function toBridgeResponse(out) {
  const label = clip(out.label, LIMITS.bridge)
  if (!label) throw new AppError('AI_BAD_OUTPUT', { message: '잇는 아이디어가 비었어요.' })
  return { label, summary: clip(out.summary, LIMITS.bridgeSummary), icon: iconOr(out.icon, 'link') }
}

/** 이름을 다듬고, 이미 있는 이름(taken)이나 서로 겹치는 이름을 빼고 want개까지 고른다. */
function freshLabels(items, taken, want) {
  const seen = new Set((taken ?? []).map(squash))
  const out = []
  for (const item of items ?? []) {
    const label = clip(item?.label, LIMITS.child)
    if (!label || seen.has(squash(label))) continue
    seen.add(squash(label))
    out.push({ ...item, label })
    if (out.length === want) break
  }
  return out
}
