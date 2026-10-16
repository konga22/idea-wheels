// 서버와 브라우저가 같이 쓰는 아이콘 목록.
// 서버: AI 출력 스키마의 아이콘 이름 목록(AI_ICON_NAMES)과 예시 응답의 아이콘에 쓴다.
// 브라우저: /shared/icons.js 로 불러와서 SVG <path d>에 그대로 넣는다.
// 모든 아이콘은 24x24 viewBox, 선(stroke) 기준이다.

/** 원을 path 문자열로 만든다. (x, y) 중심, r 반지름 */
function circle(x, y, r) {
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
}

// 마인드맵 가지에 붙는 단어 아이콘. AI는 이 이름 중에서만 고를 수 있다.
const WORD_ICON_PATHS = {
  cloudRain: 'M6.5 16a4 4 0 0 1 .4-8 5.5 5.5 0 0 1 10.6 1.5A3.25 3.25 0 0 1 17.5 16z M9 19l-.8 2 M13 19l-.8 2 M17 19l-.8 2',
  map: 'M3 6.5l6-2.5 6 2.5 6-2.5v13l-6 2.5-6-2.5-6 2.5z M9 4v13 M15 6.5v13',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z M10 20.5a2 2 0 0 0 4 0',
  camera: `M4 8.5h3.5l2-3h5l2 3H20V19H4z ${circle(12, 13.5, 3.5)}`,
  clock: `${circle(12, 12, 8.5)} M12 7.5V12l3 2`,
  users: `${circle(9, 8.5, 3)} M3.5 19.5a5.5 5.5 0 0 1 11 0 M15.5 5.8a3 3 0 0 1 0 5.4 M17 14.3a5.5 5.5 0 0 1 3.5 5.2`,
  salt: 'M8 10h8l-1 10H9z M8.5 10l1.2-5h4.6l1.2 5 M11 7.3h.01 M13 7.3h.01',
  jar: 'M7 4h10v3H7z M7.5 7c-1 1.2-1.5 2.4-1.5 4v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-8c0-1.6-.5-2.8-1.5-4 M9 13h6',
  coconut: `${circle(12, 13.5, 7)} M10 11.5h.01 M14 11.5h.01 M12 14.5h.01 M12 6.5c.5-2 2.5-3.5 5-3.5`,
  seaweed: 'M5 5h14v14H5z M8 9.5c1.3 1 2.7-1 4 0s2.7 1 4 0 M8 14.5c1.3 1 2.7-1 4 0s2.7 1 4 0',
  icecream: `${circle(12, 8, 4.5)} M8 10.5l4 10.5 4-10.5`,
  cracker: 'M6 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M9 9h.01 M15 9h.01 M12 12h.01 M9 15h.01 M15 15h.01',
  route: `${circle(6, 18, 2)} ${circle(18, 6, 2)} M8 18h6.5a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6H16`,
  tree: 'M12 21v-5 M12 3l6 7.5h-3l4 5.5H5l4-5.5H6z',
  sound: 'M4 9.5v5h3.5l5 4v-13l-5 4z M16 9a4 4 0 0 1 0 6 M18.5 6.5a7.5 7.5 0 0 1 0 11',
  house: 'M4 11l8-7 8 7v9H4z M10 20v-5h4v5',
  book: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3 M9 7h6',
  cup: 'M5 10h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 11h1.5a2.5 2.5 0 0 1 0 5H16 M9 3.5c0 1.8 1.5 2 1.5 3.8 M12.5 3.5c0 1.8 1.5 2 1.5 3.8',
  bowl: 'M3 11.5h18a9 9 0 0 1-18 0z M8 8.5c0-1.8 1.5-2 1.5-3.8 M12 8.5c0-1.8 1.5-2 1.5-3.8 M16 8.5c0-1.8 1.5-2 1.5-3.8',
  corn: 'M12 3c2.8 0 4 4 4 8s-1.2 8.5-4 10c-2.8-1.5-4-6-4-10s1.2-8 4-8z M8.5 9h7 M8.2 13h7.6 M8.8 17h6.4 M12 3v18',
  cheese: 'M3 17l10-9 8 3.5V17z M3 17v3h18v-3 M10 14h.01 M15 13.5h.01',
  cube: 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8',
  citrus: `${circle(12, 12, 8.5)} M12 3.5v17 M3.5 12h17 M6 6l12 12 M18 6L6 18`,
  bar: 'M5 4h14v16H5z M5 9.3h14 M5 14.6h14 M12 4v16',
  potato: 'M6.5 7.5c3.5-3.5 11-2.5 12.3 2.2 1.2 4.4-1.8 9.3-7.3 9.3S3.6 15 4 11.7c.2-1.6 1.2-3 2.5-4.2z M10 10h.01 M14 13h.01 M9.5 14.5h.01',
  honey: 'M12 3l7.5 4.3v8.4L12 20l-7.5-4.3V7.3z M12 8.5l3.5 2v4l-3.5 2-3.5-2v-4z',
  leaf: 'M5 19C5 10.5 11 5 20 5c0 9-6 15-14 15 M5 19l7.5-7.5',
  garlic: 'M12 3.5c-1 2.2-6.5 5-6.5 10a6.5 6.5 0 0 0 13 0c0-5-5.5-7.8-6.5-10z M12 9v11 M9 11.5c-.8 2-1 4.5 0 8 M15 11.5c.8 2 1 4.5 0 8',
  calendar: 'M4 6h16v14H4z M4 10.5h16 M8.5 3.5v4 M15.5 3.5v4',
  mic: 'M9 5.5a3 3 0 0 1 6 0V11a3 3 0 0 1-6 0z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5V21',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0z M8 5.5H5a3 3 0 0 0 3 4 M16 5.5h3a3 3 0 0 1-3 4 M12 13v4 M10 17h4v4h-4z',
  message: 'M5 5h14v10H10l-5 4z',
  pin: `M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z ${circle(12, 10, 2.2)}`,
  card: 'M3 6h18v12H3z M3 10h18 M7 14.5h4',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z',
  question: `${circle(12, 12, 9)} M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.8 M12 17h.01`,
  note: 'M5.5 3h9l4 4v14h-13z M14.5 3v4h4 M8.5 12h7 M8.5 16h4.5',
  person: `${circle(12, 7.5, 3.5)} M5.5 21v-1.5a6.5 6.5 0 0 1 13 0V21`,
  paw: `${circle(12, 15.5, 4)} ${circle(6, 10, 1.8)} ${circle(9.6, 6.2, 1.8)} ${circle(14.4, 6.2, 1.8)} ${circle(18, 10, 1.8)}`,
  flag: 'M5.5 21V4 M5.5 4.5h12l-2.5 4 2.5 4h-12',
  bolt: 'M13 3L5 14h6.5l-1.5 7 8-11h-6.5z',
  bus: 'M5 4h14v13H5z M5 11h14 M8 20v-3 M16 20v-3 M8.5 14h.01 M15.5 14h.01',
  store: 'M4 9.5L6 4h12l2 5.5 M4.5 9.5V20h15V9.5 M9.5 20v-5.5h5V20 M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0',
  shield: 'M12 3l8 3v6c0 5-3.8 8-8 9-4.2-1-8-4-8-9V6z M8.8 12l2.2 2.2 4.2-4.4',
  droplet: 'M12 3s6.5 7.2 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.2 12 3 12 3z',
  globe: `${circle(12, 12, 9)} M3 12h18 M12 3c3.2 3.2 3.2 14.8 0 18 M12 3c-3.2 3.2-3.2 14.8 0 18`,
  thermometer: 'M10 14.5V5.5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z M12 9v8',
  utensils: 'M7 3v8 M5 3v5a2 2 0 0 0 4 0V3 M7 11v10 M17 3c-2 0-3.2 2.2-3.2 5.2S15 12 17 12 M17 3v18',
  code: 'M8.5 8l-4 4 4 4 M15.5 8l4 4-4 4 M13.5 5l-3 14',
  bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.9 10.6c.6.6.9 1.4.9 2.4h6c0-1 .3-1.8.9-2.4A6 6 0 0 0 12 3z',
  umbrella: 'M3 12a9 9 0 0 1 18 0z M12 12v6.5a2 2 0 0 0 4 0 M12 3v.5',
  mail: 'M4 6h16v12H4z M4 7l8 6 8-6',
  balloon: `${circle(12, 9, 5.5)} M11 15.5h2l-1 1.5z M12 17c0 2-2 2.5-2 4.5`,
  pencil: 'M4 20h4L19 9l-4-4L4 16z M14 6l4 4',
  berry: 'M12 8c-4 0-6.5 2.4-6.5 5.4 0 3.8 3.4 7.2 6.5 7.6 3.1-.4 6.5-3.8 6.5-7.6C18.5 10.4 16 8 12 8z M8.5 4.5L12 8l3.5-3.5 M12 3v5 M10 12.5h.01 M14 12.5h.01 M12 15.5h.01 M10 18h.01 M14 18h.01',
  seeds: 'M8 4.5c1.6 1.6 1.6 4.4 0 6-1.6-1.6-1.6-4.4 0-6z M16 4.5c1.6 1.6 1.6 4.4 0 6-1.6-1.6-1.6-4.4 0-6z M12 13c1.6 1.6 1.6 4.4 0 6-1.6-1.6-1.6-4.4 0-6z',
  pepper: 'M16 8c-3.2-.2-6.6 2-8.6 5.6S4.6 19.4 3.5 20.5c3.4.6 7.6-.8 10.6-3.9s4.3-6.6 1.9-8.6z M16 8c1.3-.2 2.2.6 2.3 1.8 M16.6 8.1c0-1.8 1.2-3.3 3.4-3.6',
  barcode: 'M4 5v14 M7 5v14 M9.5 5v14 M13 5v14 M15.5 5v14 M18 5v14 M20.5 5v14',
  ballot: 'M4 12h16v8H4z M8 12V4h8v8 M10.5 8l1.2 1.2L14 7',
  search: `${circle(10.5, 10.5, 6.5)} M15.5 15.5L20 20`,
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  wheelchair: `${circle(10, 4.5, 1.6)} M10 7.5v5.5h5.5l2.5 5.5 M10 10h5 M8 10.6a5.5 5.5 0 1 0 7.4 6.9`,
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M11 18h2',
  sleep: 'M18.5 14.5A7.5 7.5 0 1 1 9.5 5.5a6 6 0 0 0 9 9z M14 3.5h4l-4 4h4',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
}

// 화면 틀에만 쓰는 아이콘. AI가 고르지 않는다.
const UI_ICON_PATHS = {
  menu: 'M4 7h16M4 12h10M4 17h16',
  chevronDown: 'M6 9l6 6 6-6',
  chevronUp: 'M6 15l6-6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  newIdea: 'M12 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6 M17 4l3 3-8 8H9v-3z',
  dice: 'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z M9 9h.01 M15 9h.01 M9 15h.01 M15 15h.01',
  scatter: `${circle(12, 12, 2.2)} M12 3.5v3.5M19 6.5l-2.4 2.2M20.5 14.5h-3.6M15.5 20l-1.6-3M6 18.5l2.6-2.4M3.5 9.5l3.4 1.3`,
  send: 'M12 19V5M6 11l6-6 6 6',
  bookmark: 'M7 4h10v16l-5-4-5 4z',
  download: 'M12 4v11 M7 10l5 5 5-5 M5 20h14',
  minus: 'M6 12h12',
  plus: 'M12 6v12M6 12h12',
  fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  grow: `${circle(5, 12, 2)} M7 12c4 0 5-6 10-6M7 12h10M7 12c4 0 5 6 10 6 ${circle(19, 6, 1.6)} ${circle(19, 12, 1.6)} ${circle(19, 18, 1.6)}`,
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  fold: `${circle(12, 12, 8)} M8 12h8`,
  unfold: `${circle(12, 12, 8)} M8 12h8 M12 8v8`,
  trash: 'M5 7h14 M10 7V5h4v2 M7 7l1 12h8l1-12',
  pin: 'M12 16v5 M8 3h8l-1 6 3.5 4.5h-13L9 9z',
  share: `${circle(18, 5, 2.5)} ${circle(6, 12, 2.5)} ${circle(18, 19, 2.5)} M8.2 10.8l7.6-4.6 M8.2 13.2l7.6 4.6`,
  image: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9.5h.01',
  reroll: 'M20 11a8 8 0 0 0-14.3-4.9L4 8 M4 4v4h4 M4 13a8 8 0 0 0 14.3 4.9L20 16 M20 20v-4h-4',
  create: `${circle(5, 5, 2)} ${circle(5, 12, 2)} ${circle(5, 19, 2)} ${circle(19, 12, 2.6)} M7 5.5c5 .5 6 5 9.4 6.2M7 12h9.4M7 18.5c5-.5 6-5 9.4-6.2`,
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  sun: `${circle(12, 12, 4)} M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4`,
}

export const ICON_PATHS = { ...WORD_ICON_PATHS, ...UI_ICON_PATHS }

/** AI 출력 스키마의 enum. AI는 이 이름만 쓸 수 있다. */
export const AI_ICON_NAMES = Object.keys(WORD_ICON_PATHS)

/** 단어 → 아이콘. AI가 아이콘을 안 줬거나 예시 응답일 때 쓴다. */
export const WORD_ICON = {
  // 음식 개발
  커피: 'cup', 라면: 'bowl', 옥수수: 'corn', 치즈: 'cheese', 떡: 'cube', 김치: 'jar', 초콜릿: 'bar', 레몬: 'citrus',
  감자: 'potato', 꿀: 'honey', 버터: 'cube', 고추장: 'jar', 바닐라: 'leaf', 두부: 'cube', 마늘: 'garlic',
  녹차: 'leaf', 요거트: 'cup', 단호박: 'potato', 들기름: 'droplet', 유자: 'citrus', 계란: 'potato', 바질: 'leaf',
  딸기: 'berry', 고구마: 'potato', 참깨: 'seeds', 생강: 'garlic', 시나몬: 'tree', 땅콩: 'seeds', 오트밀: 'bowl', 할라피뇨: 'pepper',
  // 프로그램 개발
  알림: 'bell', 지도: 'map', 캘린더: 'calendar', 카메라: 'camera', 음성인식: 'mic', 타이머: 'clock', 날씨: 'cloudRain',
  랭킹: 'trophy', 채팅: 'message', 위치: 'pin', 결제: 'card', 추천: 'star', 퀴즈: 'question', 걸음수: 'route', 메모: 'note',
  일기: 'book', 알람: 'clock', 공유: 'link', 사진첩: 'camera', 가계부: 'card', 친구: 'users', 음악: 'sound', 챗봇: 'message',
  번역: 'globe', 바코드: 'barcode', 투표: 'ballot', 습관: 'calendar', 검색: 'search', 스캐너: 'barcode', 위젯: 'grid',
  // 공모전 주제
  환경: 'leaf', 고령화: 'person', 반려동물: 'paw', 지역축제: 'flag', 청소년: 'person', 에너지: 'bolt', 교통: 'bus',
  일회용품: 'cup', 전통시장: 'store', 안전: 'shield', '1인가구': 'house', '물 부족': 'droplet', 다문화: 'globe',
  독서: 'book', 기후: 'thermometer', 미세먼지: 'cloudRain', 골목상권: 'store', 유기견: 'paw', 농촌: 'tree',
  재활용: 'leaf', '공공 도서관': 'book', 소상공인: 'store', 공원: 'tree', '청년 주거': 'house',
  저출생: 'person', '장애인 이동권': 'wheelchair', '디지털 격차': 'phone', '학교 폭력': 'shield', '탄소 중립': 'leaf', '수면 부족': 'sleep',
  // 랜덤 아이디어 · 가지 넓히기에서 자주 나오는 말
  비: 'cloudRain', 시간: 'clock', 모임: 'users', 소금: 'salt', 발효: 'jar', 코코넛: 'coconut', 김: 'seaweed',
  아이스: 'icecream', 부각: 'cracker', 길: 'route', 나무: 'tree', 소리: 'sound', 동네: 'house', 공부: 'book',
  버스: 'bus', 고양이: 'paw', 시계: 'clock', 라디오: 'sound', 책: 'book', 별: 'star', 번개: 'bolt', 물방울: 'droplet',
  지구본: 'globe', 깃발: 'flag', 우산: 'umbrella', 편지: 'mail', 풍선: 'balloon', 종: 'bell', 컵: 'cup',
  '누가 쓰나': 'users', '더 키워 보기': 'bulb',
}

export const CATEGORY_ICON = { '음식 개발': 'utensils', '프로그램 개발': 'code', '공모전 주제': 'flag' }

/**
 * 가지 이름에 맞는 아이콘 이름을 고른다.
 * '비 · 날씨'처럼 가운데점이 있으면 앞 단어로도 찾아본다.
 */
export function iconFor(label, category) {
  const head = String(label).split(' · ')[0].trim()
  return WORD_ICON[label] ?? WORD_ICON[head] ?? CATEGORY_ICON[category] ?? 'bulb'
}
