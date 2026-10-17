// 발표 슬라이드 내용. 글자는 h()로 넣으므로 태그를 쓰지 않는다. **굵게** · `코드`만 알아본다.
// scene: 오른쪽 앱 화면에 틀 장면 (js/demo/scenes.js). null이면 앞 슬라이드의 화면을 그대로 둔다.
// 숫자는 README · scripts/results/의 실제 측정값이다.

/**
 * @typedef {{ type: 'steps', items: { title: string, text?: string }[] }
 *   | { type: 'list', items: string[] }
 *   | { type: 'cards', items: { title: string, text: string, tone?: 'blue' | 'orange' }[] }
 *   | { type: 'table', head: string[], rows: string[][], mark?: number }
 *   | { type: 'mash', mash: string, picks: { jamo: string, reading: string }[], result: string }
 *   | { type: 'stats', items: { value: string, label: string }[] }
 *   | { type: 'words', words: string[], result: string }
 *   | { type: 'flow', columns: { title: string, items: string[], tone?: 'blue' | 'orange' | 'ink' }[] }
 *   | { type: 'quote', text: string }} Block
 * @typedef {{ id: string, section: string, title: string, lead?: string, blocks?: Block[], hint?: string, scene: string | null, cover?: boolean }} Slide
 */

/** @type {Slide[]} */
export const SLIDES = [
  {
    id: 'cover',
    cover: true,
    section: '팀 낌꽌혂 · 공통 주제 「보조바퀴」',
    title: '보조바퀴',
    lead: '단어 세 개, 아니면 키보드 난타 한 줄.\n엉뚱한 아이디어를 마인드맵으로 넓혀 줘요.',
    blocks: [{ type: 'stats', items: [{ value: '5', label: 'AI 작업' }, { value: '112', label: '테스트' }, { value: '0원', label: '이 발표의 AI 비용' }] }],
    hint: '오른쪽은 진짜 앱이에요. 발표하면서 직접 눌러 볼 수 있어요.',
    scene: 'start',
  },
  {
    id: 'topic',
    section: '공통 주제',
    title: '아이디어가 막힐 때 옆에서 받쳐 주는 보조바퀴',
    blocks: [
      { type: 'steps', items: [{ title: '분야 고르기' }, { title: '단어 3개 뽑기' }, { title: '다시 뽑기' }, { title: '창조', text: 'AI' }] },
      {
        type: 'cards',
        items: [
          { title: '메인 기능 · 공통', text: '단어 조합 — 분야에서 단어 3개를 뽑아 아이디어 하나로', tone: 'blue' },
          { title: '팀 기능 · 낌꽌혂', text: '난반사 랜덤 · 마인드맵 · 가지 넓히기 · 보관 · 공유 · 발표 모드', tone: 'orange' },
        ],
      },
    ],
    scene: 'start',
  },
  {
    id: 'words',
    section: '메인 기능 · 단어 조합',
    title: '분야를 고르면 단어 3개',
    blocks: [
      {
        type: 'list',
        items: [
          '**음식 개발 · 프로그램 개발 · 공모전 주제** 중에 고르거나 직접 적어요',
          '**다시 뽑기**는 방금 나온 단어를 피해서 뽑아요',
          '다시 뽑기 목표 **0.5초** — 1000번 뽑아도 0.5초보다 한참 빨라요 (테스트)',
        ],
      },
    ],
    hint: '오른쪽에서 ‘다시 뽑기’나 ‘창조’를 눌러 보세요.',
    scene: 'words',
  },
  {
    id: 'combo',
    section: '메인 기능 · 단어 조합',
    title: '창조: 세 단어를 모두 쓴 아이디어 하나',
    blocks: [
      { type: 'words', words: ['고구마', '바닐라', '김치'], result: '김치 국물 소스를 곁들인 바닐라 군고구마 아이스크림' },
      { type: 'list', items: ['단어마다 가지가 하나씩 생겨서 그대로 **마인드맵 씨앗**이 돼요', 'Claude Sonnet 5.5 · 중간값 **4.6초**'] },
    ],
    scene: 'combo',
  },
  {
    id: 'decode',
    section: '팀 기능 · 난반사 랜덤',
    title: '주제만 적으면 리트리버가 키보드를 두드려요',
    blocks: [
      {
        type: 'steps',
        items: [
          { title: '난타', text: '리트리버가 자판을 마구 친 한 줄' },
          { title: '해독', text: 'AI가 암호 해독가처럼 실제 낱말 조각 3개를 읽어요' },
          { title: '엮기', text: '조각을 주제에 맞춰 아이디어 하나로' },
        ],
      },
      { type: 'quote', text: '아이디어는 엉뚱한 것에서 온다' },
    ],
    hint: '기다리는 동안 발도장이 찍히고, 찾은 조각이 하나씩 나타나요.',
    scene: 'decode',
  },
  {
    id: 'presenter',
    section: '팀 기능 · 난반사 랜덤',
    title: '해독은 이렇게: 난타에서 실제 낱말을 읽어요',
    blocks: [
      {
        type: 'mash',
        mash: '.ㅇㅐ,ㅁㅎㅓㅅㄱㅣㅍ,ㄱㅠㄹㅛㅊ,.ㅂㅛㄷㅍ',
        picks: [{ jamo: 'ㅇㅐ', reading: '애 · 애완동물' }, { jamo: 'ㄱㅠㄹ', reading: '귤 · 껍질 까기' }, { jamo: 'ㅁㅎㅓ', reading: '머 · 뭐?' }],
        result: '코드 오류를 귤처럼 한 겹씩 까서 설명해 주는 디버깅 도우미',
      },
      { type: 'list', items: ['서버가 조각이 난타 안에 정말 있는지 **다시 대조**해요 (verified)', '**발표 모드**는 읽은 글자를 칠해서 그대로 보여 줘요'] },
    ],
    scene: 'presenter',
  },
  {
    id: 'mindmap',
    section: '팀 기능 · 마인드맵',
    title: '결과는 바로 마인드맵이 돼요',
    blocks: [
      {
        type: 'list',
        items: [
          '**SVG로 직접** 그려요 — 마인드맵 라이브러리 없음',
          '끌어서 옮기고, 두 손가락으로 **50~250%** 확대',
          '조각 가지는 **주황**, 단어 · 생각 가지는 흰색',
          '발표 모드에서는 조각 가지에 읽은 자모가 붙어요',
        ],
      },
    ],
    hint: '오른쪽 가지를 눌러 보세요.',
    scene: 'mindmap',
  },
  {
    id: 'expand',
    section: '팀 기능 · 가지 넓히기',
    title: '가지를 골라 더 넓혀요',
    blocks: [
      {
        type: 'table',
        head: ['동작', '하는 일', '응답'],
        rows: [
          ['더 뻗기', '이어지는 생각 2~3개', '2.7초'],
          ['엉뚱하게', '새 난타에서 읽은 조각 2개', '2.5초'],
          ['직접 쓰기', '손으로 적은 생각 하나', '–'],
          ['잇기', '두 가지를 섞은 새 아이디어', '3.6초'],
        ],
      },
      { type: 'list', items: ['잇기 예: **귤 · 껍질 까기 × 애 · 애완동물** → 귤냥이 껍질 디버거'] },
    ],
    scene: 'expand',
  },
  {
    id: 'archive',
    section: '팀 기능 · 보관 · 공유',
    title: '모아 두고, 보내고, 발표해요',
    blocks: [
      {
        type: 'cards',
        items: [
          { title: '보관함', text: '브라우저에 100개까지. 고정 · 찾기 · 이름 바꾸기, 새로고침해도 이어져요' },
          { title: '공유 링크', text: '서버에 저장하지 않고 주소 뒤 #s=에 압축해서 보내요. 받는 쪽은 보기 전용' },
          { title: 'PNG · 발표 모드', text: '지금 테마 색 그대로 내려받기. 해독 과정을 칠해서 보여 주기' },
        ],
      },
    ],
    scene: 'archive',
  },
  {
    id: 'stack',
    section: '만든 방법',
    title: '빌드 없는 화면 + 키를 지키는 서버',
    blocks: [
      {
        type: 'flow',
        columns: [
          { title: '브라우저', items: ['js/main — 단어 조합', 'js/team — 난반사 랜덤 · 마인드맵', 'js/app.js — 둘이 만나는 곳'], tone: 'blue' },
          { title: 'Express 5 서버', items: ['입력 검증 · 요청 제한', '프롬프트 · 구조화 출력', 'AI 답 다시 확인'], tone: 'ink' },
          { title: 'Claude', items: ['Sonnet 5.5', 'API 키는 서버에만'], tone: 'orange' },
        ],
      },
      { type: 'list', items: ['`js/main`은 `js/team`을 부르지 않아요 — 테스트가 지켜요', 'Vanilla JS · ES 모듈 · 프레임워크와 빌드 없음'] },
    ],
    scene: 'start',
  },
  {
    id: 'model',
    section: '만든 방법',
    title: '모델은 직접 재 보고 골랐어요',
    blocks: [
      {
        type: 'table',
        head: ['모델', '창조 중간값', '해독 중간값', '1회 비용 (창조)'],
        rows: [
          ['Haiku 5.5', '3.3초', '12.1초', '$0.0002'],
          ['Sonnet 5.5', '4.6초', '9.8초', '$0.0047'],
          ['Opus 5.5', '7.0초', '11.6초', '$0.0090'],
        ],
        mark: 1,
      },
      { type: 'list', items: ['작업마다 10번씩 불러서 쟀어요 (2026-10-17)', '품질은 Sonnet ≈ Opus > Haiku → **Sonnet 5.5**', '해독은 아직 5초를 못 맞춰서 리트리버 로딩이 기다림을 메워요'] },
    ],
    scene: null,
  },
  {
    id: 'trust',
    section: '만든 방법',
    title: '믿고 쓸 수 있게',
    blocks: [
      { type: 'stats', items: [{ value: '112', label: '테스트 (node:test)' }, { value: '20/분', label: 'IP마다 AI 요청' }, { value: '15초', label: 'AI 응답 제한' }] },
      {
        type: 'list',
        items: [
          'AI 답은 그대로 믿지 않아요 — 서버가 **길이 · 아이콘 · 조각 위치**를 다시 확인',
          '화면 코드에 키가 들어가면 테스트가 실패해요',
          'CSP · innerHTML 금지 · 키가 없으면 예시 응답으로 실행',
        ],
      },
    ],
    scene: null,
  },
  {
    id: 'end',
    cover: true,
    section: '마무리',
    title: '직접 눌러 보세요',
    lead: '남은 일: Render 배포 · 해독 응답 5초 이하 · PNG 안에 웹폰트',
    blocks: [{ type: 'quote', text: '보조바퀴를 달면 엉뚱한 생각도 넘어지지 않아요' }],
    hint: '감사합니다 — 팀 낌꽌혂',
    scene: 'start',
  },
]
