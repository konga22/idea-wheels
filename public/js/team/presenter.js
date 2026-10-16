// [팀 기능] 발표 모드: 만드는 중에 해독 과정(난타 → 조각 → 낱말)을 그대로 보여 준다. (기술 스펙 8.3)
// 켜는 법: 보관함 서랍의 스위치(bb.v1.settings.presenter), 또는 주소에 ?presenter=1
import { load, save } from '../core/storage.js'

const fromUrl = () => new URLSearchParams(window.location.search).get('presenter') === '1'

export function initialPresenter() {
  return fromUrl() || load('settings', {}).presenter === true
}

/** 스위치로 바꾼 값은 저장한다. */
export function savePresenter(on) {
  save('settings', { ...load('settings', {}), presenter: Boolean(on) })
}
