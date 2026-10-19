// 화면이 그려지기 전에 라이트/다크를 정해서 깜빡임을 막는다.
// 모듈이 아니라 일반 스크립트라서 <head>에서 바로 실행된다. 규칙은 core/theme.js와 같다.
// 발표 페이지(/slides)와 그 안의 앱 화면(?demo=1)은 bb.demo.v1.settings를 같이 쓴다. (js/demo/)
(function () {
  var demo = /[?&]demo=1(&|$)/.test(location.search) || location.pathname.indexOf('/slides') === 0
  try {
    var settings = JSON.parse(localStorage.getItem((demo ? 'bb.demo.v1.' : 'bb.v1.') + 'settings') || '{}')
    var theme = settings.theme || 'system'
    var dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.className = dark ? 'bb-dark' : 'bb-light'
  } catch (e) {
    // 저장소를 못 읽어도 기본 라이트로 그린다.
  }
  // 발표 화면은 OS의 '애니메이션 효과 끄기'(prefers-reduced-motion)를 따르지 않는다.
  // 학교 PC처럼 그 설정이 켜진 컴퓨터로 발표해도 발도장 · 시트 올라오기가 보여야 한다. (base.css)
  if (demo) document.documentElement.classList.add('bb-demo')
})()
