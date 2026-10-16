// 화면이 그려지기 전에 라이트/다크를 정해서 깜빡임을 막는다.
// 모듈이 아니라 일반 스크립트라서 <head>에서 바로 실행된다. 규칙은 core/theme.js와 같다.
(function () {
  try {
    var settings = JSON.parse(localStorage.getItem('bb.v1.settings') || '{}')
    var theme = settings.theme || 'system'
    var dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.className = dark ? 'bb-dark' : 'bb-light'
  } catch (e) {
    // 저장소를 못 읽어도 기본 라이트로 그린다.
  }
})()
