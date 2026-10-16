// 화면에 보여 줄 값 꾸미기

/** 시작 시각부터 지난 시간. 예: '1.4초' */
export function seconds(startedAt, now = Date.now()) {
  return `${(Math.max(0, now - startedAt) / 1000).toFixed(1)}초`
}
