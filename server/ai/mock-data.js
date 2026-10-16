// 예시 응답(mock) 데이터. 키 없이 개발하거나, 발표 당일 AI에 연결하지 못할 때 쓴다.
// 형식은 기술 스펙 5.2의 RandomResponse / ComboResponse에서 meta를 뺀 것과 같다.
import { iconFor } from '../../shared/icons.js'

/** 슬롯 순서: [조각 1, 조각 2, '더 키워 보기', '누가 쓰나', 조각 3] */
function decodeIdea({ rootLabel, title, summary, frags, add, grow, who }) {
  const [a, b, c] = frags
  const frag = (f, children) => ({ kind: 'frag', label: f.label, icon: iconFor(f.label), jamo: f.jamo, children: children.map(label => ({ label })) })
  const aspect = (label, children) => ({ kind: 'aspect', label, icon: iconFor(label), children: children.map(label => ({ label })) })
  return {
    fragments: frags.map(f => ({ jamo: f.jamo, label: f.label })),
    idea: { title, summary, rootLabel },
    seed: {
      branches: [
        frag(a, [...a.kids, add]),
        frag(b, b.kids),
        aspect('더 키워 보기', grow),
        aspect('누가 쓰나', who),
        frag(c, c.kids),
      ],
    },
  }
}

/** 주제 분류별 예시. 같은 분류를 다시 고르면 다음 예시가 나온다. */
export const MOCK_DECODES = {
  program: [
    decodeIdea({
      rootLabel: '우산 챙김 알림 앱',
      title: '비 소식과 이동 경로를 읽고, 우산을 챙기라고 알려 주는 앱',
      summary: '강수 예보와 평소 다니는 길을 함께 보고, 비가 오기 전 외출 시간에 맞춰 알림을 보내요.',
      frags: [
        { jamo: 'ㅂㅣ', label: '비 · 날씨', kids: ['강수 예보 API', '강수 확률 기준'] },
        { jamo: 'ㅈㅣㄷㅗ', label: '지도 · 이동', kids: ['출퇴근 경로', '도착 시간 예측'] },
        { jamo: 'ㅇㅏㄹ', label: '알림', kids: ['외출 30분 전', '우산 챙김 체크'] },
      ],
      add: '비 그친 뒤 알림',
      grow: ['공유 우산 연결', '워치 진동 알림'],
      who: ['통학하는 학생', '출퇴근 직장인'],
    }),
    decodeIdea({
      rootLabel: '모임 사진 타임라인',
      title: '모임에서 찍은 사진을 시간 순서대로 모아 하루 기록으로 엮어 주는 앱',
      summary: '여러 사람이 찍은 사진을 촬영 시각으로 맞춰 정리하고, 모임이 끝나면 하루 기록을 자동으로 만들어요.',
      frags: [
        { jamo: 'ㅋㅏ', label: '카메라', kids: ['함께 찍기', '사진 자동 모으기'] },
        { jamo: 'ㅅㅣㄱㅏㄴ', label: '시간', kids: ['촬영 시각 정렬', '하루 타임라인'] },
        { jamo: 'ㅁㅗ', label: '모임', kids: ['참여 링크', '끝나면 기록 공유'] },
      ],
      add: '사진 골라내기',
      grow: ['영상 하이라이트', '앨범 인쇄'],
      who: ['동아리', '여행 친구들'],
    }),
  ],
  food: [
    decodeIdea({
      rootLabel: '짠단 코코넛 디저트',
      title: '발효 코코넛 크림에 소금을 더한 짠단 디저트',
      summary: '코코넛 크림을 하루 발효해 새콤함을 내고, 굵은 소금으로 단맛을 또렷하게 살려요.',
      frags: [
        { jamo: 'ㅅㅗㄱㅡㅁ', label: '소금', kids: ['굵은 천일염', '단맛 대비'] },
        { jamo: 'ㅂㅏㄹ', label: '발효', kids: ['하루 숙성', '새콤한 맛'] },
        { jamo: 'ㅋㅗ', label: '코코넛', kids: ['코코넛 크림', '식감 토핑'] },
      ],
      add: '소금 캐러멜',
      grow: ['컵 디저트 판매', '계절 과일 버전'],
      who: ['단짠 러버', '비건 손님'],
    }),
    decodeIdea({
      rootLabel: '김 부각 아이스크림',
      title: '바삭한 김 부각을 부숴 올린 단짠 아이스크림',
      summary: '고소한 김 부각의 짠맛이 바닐라 아이스크림의 단맛을 끌어올려요. 편의점 디저트로 팔기 좋아요.',
      frags: [
        { jamo: 'ㄱㅣㅁ', label: '김', kids: ['김 부각 토핑', '고소한 짠맛'] },
        { jamo: 'ㅇㅏㅇㅣ', label: '아이스', kids: ['바닐라 베이스', '차가운 식감'] },
        { jamo: 'ㅂㅜ', label: '부각', kids: ['바삭한 식감', '편의점 디저트'] },
      ],
      add: '들기름 향',
      grow: ['한식 디저트', '기념품 포장'],
      who: ['외국인 관광객', '새 맛 탐험가'],
    }),
  ],
  contest: [
    decodeIdea({
      rootLabel: '나무 그늘 통학길 지도',
      title: '통학길 나무 그늘을 지도로 모아 폭염 시간대를 피하게 돕는 캠페인',
      summary: '학생들이 직접 그늘 위치를 기록하고, 가장 더운 시간대에 그늘이 많은 길을 추천해요.',
      frags: [
        { jamo: 'ㄱㅣㄹ', label: '길 · 통학', kids: ['등하굣길 조사', '안전한 경로'] },
        { jamo: 'ㄴㅏㅁㅜ', label: '나무 · 그늘', kids: ['그늘 위치 기록', '참여형 지도'] },
        { jamo: 'ㅅㅣㄱㅏㄴ', label: '시간', kids: ['폭염 시간대', '알림 캠페인'] },
      ],
      add: '횡단보도 위치',
      grow: ['구청과 함께', '나무 심기 제안'],
      who: ['초등학생', '학부모'],
    }),
    decodeIdea({
      rootLabel: '동네 소리 지도',
      title: '동네의 소음과 조용한 곳을 소리 지도로 만들어 공부 장소를 찾는 캠페인',
      summary: '학생들이 시간대별 소리 크기를 기록해 지도에 올리고, 조용히 공부할 수 있는 곳을 함께 찾아요.',
      frags: [
        { jamo: 'ㅅㅗ', label: '소리', kids: ['소음 측정', '시간대별 기록'] },
        { jamo: 'ㄷㅗㅇ', label: '동네', kids: ['우리 동네 지도', '참여 학생 모집'] },
        { jamo: 'ㄱㅗㅇ', label: '공부', kids: ['조용한 장소', '도서관 대안'] },
      ],
      add: '소리 색깔 지도',
      grow: ['소음 민원 자료', '주민 투표'],
      who: ['수험생', '재택 근무자'],
    }),
  ],
}

/** 주제 글에서 예시 분류를 고른다. */
export function decodeBucket(topic) {
  if (/음식|요리|맛|디저트|메뉴|카페|레시피|간식/.test(topic)) return 'food'
  if (/공모전|캠페인|환경|사회|지역|학교|봉사/.test(topic)) return 'contest'
  return 'program'
}

// 단어 조합 예시에서 단어 가지 밑에 붙일 말. 슬롯마다 다른 말을 쓴다.
const COMBO_EXTRA = {
  '음식 개발': { kids: ['맛 살리기', '어울리는 재료', '대신 쓸 재료', '조리법 바꾸기', '모양 바꾸기', '곁들일 음료', '이름 짓기'], who: ['새 맛 탐험가', '편의점 손님'], grow: ['한정판 메뉴', '레시피 공유'] },
  '프로그램 개발': { kids: ['기능 범위', '데이터 출처', '화면 구성', '알림 방식', '저장 방식', '첫 화면', '공유 기능'], who: ['학생', '직장인'], grow: ['알림 연동', '친구와 공유'] },
  '공모전 주제': { kids: ['현황 조사', '대상 정하기', '홍보 방법', '참여 방법', '성과 측정', '협력 기관', '포스터 문구'], who: ['청소년', '지역 주민'], grow: ['학교와 함께', 'SNS 챌린지'] },
  기타: { kids: ['활용법', '넓혀 보기', '다르게 보기', '줄여 보기', '합쳐 보기', '거꾸로 보기', '이름 짓기'], who: ['나', '친구들'], grow: ['다른 분야로', '팀 프로젝트로'] },
}

/** 받침이 있으면 withFinal, 없으면 noFinal을 붙인다. (을/를, 과/와) */
function josa(word, withFinal, noFinal) {
  const code = word.charCodeAt(word.length - 1)
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0
  return word + (hasFinal ? withFinal : noFinal)
}

/** 으로/로: 받침이 없거나 ㄹ 받침이면 '로' */
function josaRo(word) {
  const code = word.charCodeAt(word.length - 1)
  const final = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 : 0
  return word + (final === 0 || final === 8 ? '로' : '으로')
}

function comboTitle(category, [a, b, c]) {
  if (category === '음식 개발') return `${a}향을 입힌 ${c} 토핑 ${b}`
  if (category === '프로그램 개발') return `${josa(a, '과', '와')} ${josa(b, '을', '를')} 묶어 ${c}까지 챙겨 주는 앱`
  if (category === '공모전 주제') return `${a} 문제를 ${b} 관점에서 풀고 ${josaRo(c)} 넓히는 캠페인`
  return `${a}, ${b}, ${josa(c, '을', '를')} 하나로 엮은 아이디어`
}

/** 단어 조합 예시 응답을 만든다. */
export function comboIdea(category, words) {
  const extra = COMBO_EXTRA[category] ?? COMBO_EXTRA.기타
  const [a, b, c] = words
  const k = extra.kids
  const word = (label, children) => ({ kind: 'word', label, icon: iconFor(label, category), children: children.map(x => ({ label: x })) })
  const aspect = (label, children) => ({ kind: 'aspect', label, icon: iconFor(label), children: children.map(x => ({ label: x })) })
  return {
    idea: {
      title: comboTitle(category, words),
      summary: '세 단어를 하나로 엮은 예시 응답이에요. 실제 앱에서는 이 자리를 AI가 채워요.',
      rootLabel: `${a} × ${b} × ${c}`,
    },
    seed: {
      branches: [
        word(a, [k[0], k[1], k[2]]),
        word(b, [k[3], k[4]]),
        aspect('더 키워 보기', extra.grow),
        aspect('누가 쓰나', extra.who),
        word(c, [k[5], k[6]]),
      ],
    },
  }
}

// ── 가지 넓히기 예시 응답 (프로토타입 문구) ─────────────────

const GROW_WORDS = ['더 쉽게', '같이 쓰기', '기록하기', '알림 받기', '순위 매기기', '지도로 보기', '사진으로', '시간대별로', '비용 줄이기', '게임처럼', '친구와 겨루기', '하루 요약']
const ROOT_GROW = ['언제 쓰나', '어디서 쓰나', '돈은 어떻게', '비슷한 서비스', '이름 짓기', '첫 화면']
const WILD_WORDS = ['버스', '고양이', '시계', '라디오', '나무', '책', '카메라', '별', '번개', '물방울', '지구본', '깃발', '우산', '편지', '풍선', '종', '컵']

/** 가지 이름 앞부분 ('비 · 날씨' → '비', '더 키워 보기' → '더 키워') */
function head(label) {
  const first = String(label).split(' · ')[0].trim()
  if (first.length <= 6) return first
  const words = first.split(/\s+/)
  let out = ''
  for (const word of words) {
    if (`${out} ${word}`.trim().length > 6) break
    out = `${out} ${word}`.trim()
  }
  return out || first.slice(0, 6)
}

/** 더 뻗기 예시: 가운데에서 뻗으면 관점 가지, 아니면 '대상 + 방향' */
export function mockGrow({ path, siblings }) {
  const used = new Set(siblings)
  if (path.length === 1) {
    const picks = ROOT_GROW.filter((label) => !used.has(label)).slice(0, 2)
    return { children: (picks.length >= 2 ? picks : ['또 다른 관점', '거꾸로 보기']).map((label) => ({ label, icon: iconFor(label) })) }
  }
  const target = path.at(-1)
  const start = (target.length * 7 + siblings.length * 5) % GROW_WORDS.length
  const children = []
  for (let i = 0; i < GROW_WORDS.length && children.length < 3; i++) {
    const label = `${head(target)} ${GROW_WORDS[(start + i) % GROW_WORDS.length]}`
    if (!used.has(label)) children.push({ label, icon: iconFor(target) })
  }
  return { children }
}

/** 엉뚱하게 예시: 난타에서 실제로 자모 두 덩어리를 떼어 오고, 엉뚱한 낱말을 붙인다. */
export function mockWild({ mash, siblings }, random = Math.random) {
  const jamo = String(mash).replace(/[;.,\s]/g, '')
  const used = new Set(siblings.map(head))
  const pool = WILD_WORDS.filter((w) => !used.has(w))
  const pick = () => pool.splice(Math.floor(random() * pool.length), 1)[0] ?? '별'
  const half = Math.floor(jamo.length / 2)
  return {
    children: [jamo.slice(0, Math.min(3, half)), jamo.slice(half, half + 3)].map((piece) => {
      const word = pick()
      return { label: `${word} · 엉뚱한 연결`, icon: iconFor(word), jamo: piece }
    }),
  }
}

/** 잇기 예시 */
export function mockBridge({ a, b }) {
  const x = head(a.path.at(-1))
  const y = head(b.path.at(-1))
  const templates = [`${josa(x, '과', '와')} ${y} 합치기`, `${y}에 ${x} 더하기`, `${josaRo(x)} ${y} 바꾸기`]
  const label = templates[(x.length + y.length) % templates.length]
  return { label, summary: `${x}의 장점을 ${y}에 옮겨 새로 써 보는 예시 응답이에요.`, icon: 'link' }
}
