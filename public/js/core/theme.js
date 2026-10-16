// 라이트/다크 테마. 설정은 bb.v1.settings.theme 에 'system' | 'light' | 'dark' 로 저장한다.
// 첫 화면 깜빡임은 theme-boot.js가 막고, 그 뒤 바꾸기는 여기서 한다.
import { load, save } from './storage.js'

const THEMES = ['system', 'light', 'dark']
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')

/** @returns {'system' | 'light' | 'dark'} */
export function getThemeSetting() {
  const theme = load('settings', {}).theme
  return THEMES.includes(theme) ? theme : 'system'
}

/** 지금 화면이 다크인지 */
export function isDark() {
  const theme = getThemeSetting()
  return theme === 'dark' || (theme === 'system' && darkQuery.matches)
}

/** <html> 클래스를 지금 설정에 맞춘다. */
export function applyTheme() {
  const dark = isDark()
  const root = document.documentElement
  root.classList.toggle('bb-dark', dark)
  root.classList.toggle('bb-light', !dark)
}

/** @param {'system' | 'light' | 'dark'} theme */
export function setTheme(theme) {
  if (!THEMES.includes(theme)) return
  save('settings', { ...load('settings', {}), theme })
  applyTheme()
}

/** 라이트 ↔ 다크를 바꾼다. 한 번 바꾸면 시스템 설정을 따르지 않는다. */
export function toggleTheme() {
  setTheme(isDark() ? 'light' : 'dark')
}

/** 시스템 테마가 바뀌면 따라간다. ('system'일 때만) */
export function watchSystemTheme() {
  darkQuery.addEventListener('change', () => {
    if (getThemeSetting() === 'system') applyTheme()
  })
}
