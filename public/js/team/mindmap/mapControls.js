// [팀 기능] 마인드맵 아래쪽 막대들. 한 번에 하나만 보인다:
//   글 칸(직접 쓰기 · 이름 고치기) > 잇기 안내 > 고른 가지의 동작 막대 > '채팅 다시 열기'
// '엉뚱하게'를 하는 동안에는 그 위에 리트리버 자판이 뜬다.
import { h, icon } from '../../core/dom.js'
import { keyboard, pawIcon } from '../retriever.js'
import { childrenOf } from './model.js'
import { LABEL_MAX } from './actions.js'

/** '와/과' — 받침이 있으면 과 */
const withJosa = (word) => {
  const code = word.charCodeAt(word.length - 1)
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0
  return `‘${word}’${hasFinal ? '과' : '와'}`
}

/**
 * @param {ReturnType<typeof import('../../core/store.js').createStore>} store
 * @param {ReturnType<typeof import('./actions.js').createMapActions>} actions
 * @param {{ onReopen: () => void, onAdopt: () => void, onLeaveShared: () => void }} handlers
 */
export function createMapControls(store, actions, { onReopen, onAdopt, onLeaveShared }) {
  // ── 채팅 다시 열기 ──
  const reopen = h('button', { type: 'button', class: 'bb-reopen', onClick: () => onReopen() },
    h('span', { class: 'bb-reopen__up', 'aria-hidden': 'true' }, icon('chevronUp', { stroke: 2.2 })),
    h('span', { class: 'bb-reopen__text' }, '채팅 다시 열기'),
  )

  // ── 공유 링크로 연 보기 전용 마인드맵 ──
  const shared = h('div', { class: 'bb-shared', role: 'status', hidden: true },
    h('span', { class: 'bb-shared__text' }, '보기 전용 마인드맵이에요'),
    h('button', { type: 'button', class: 'bb-pill-btn', onClick: () => onLeaveShared() }, '새로 시작'),
    h('button', { type: 'button', class: 'bb-pill-btn bb-pill-btn--primary', onClick: () => onAdopt() }, '내 보관함에 담기'),
  )

  // ── 동작 막대 ──
  const selLabel = h('span', { class: 'bb-actions__label' })
  const actionBtn = (label, iconNode, onClick, extra) =>
    h('button', { type: 'button', class: ['bb-action', extra], onClick }, iconNode, label)
  const growBtn = actionBtn('더 뻗기', icon('grow', { stroke: 1.9 }), () => actions.grow(store.get().mapSel))
  const wildBtn = actionBtn('엉뚱하게', pawIcon(20), () => actions.wild(store.get().mapSel), 'bb-action--wild')
  const mineBtn = actionBtn('직접 쓰기', icon('pencil', { stroke: 1.9 }), () => actions.openSheet('add', store.get().mapSel))
  const linkBtn = actionBtn('잇기', icon('link', { stroke: 1.9 }), () => actions.startLink(store.get().mapSel))
  const moreBtn = actionBtn('더보기', icon('more', { stroke: 3.6 }), () => actions.toggleMore())
  moreBtn.setAttribute('aria-haspopup', 'menu')

  const actionBar = h('div', { class: 'bb-actions', role: 'toolbar', 'aria-label': '고른 가지 넓히기', hidden: true },
    h('div', { class: 'bb-actions__head' },
      selLabel,
      h('button', { type: 'button', class: 'bb-actions__close', 'aria-label': '선택 해제', onClick: () => actions.deselect() },
        icon('close', { size: 18, stroke: 2 })),
    ),
    h('div', { class: 'bb-actions__grid' }, growBtn, wildBtn, mineBtn, linkBtn, moreBtn),
  )

  // ── 더보기 메뉴 ──
  const menuItem = (label, iconName, onClick, danger) =>
    h('button', { type: 'button', role: 'menuitem', class: ['bb-menu__item', danger && 'is-danger'], onClick },
      icon(iconName, { size: 18, stroke: 1.9 }), label)
  const foldLabel = h('span', {})
  const foldItem = h('button', { type: 'button', role: 'menuitem', class: 'bb-menu__item', onClick: () => actions.fold(store.get().mapSel) },
    h('span', { class: 'bb-menu__icon' }), foldLabel)
  const renameItem = menuItem('이름 고치기', 'pencil', () => actions.openSheet('rename', store.get().mapSel))
  const deleteItem = menuItem('가지 지우기', 'trash', () => actions.remove(store.get().mapSel), true)
  const menu = h('div', { class: 'bb-menu', role: 'menu', 'aria-label': '가지 더보기', hidden: true }, foldItem, renameItem, deleteItem)

  // ── 잇기 안내 ──
  const linkText = h('span', { class: 'bb-link__text' })
  const linkBanner = h('div', { class: 'bb-link', role: 'status', hidden: true },
    icon('link', { stroke: 2, className: 'bb-link__icon' }),
    linkText,
    h('button', { type: 'button', class: 'bb-pill-btn', onClick: () => actions.cancelLink() }, '취소'),
  )

  // ── 글 칸 ──
  const sheetTitle = h('label', { for: 'bb-sheet', class: 'bb-sheet__title' })
  const sheetInput = h('input', { id: 'bb-sheet', class: 'bb-sheet__input', type: 'text', autocomplete: 'off', maxlength: LABEL_MAX, enterkeyhint: 'done' })
  const sheetSubmit = h('button', { type: 'submit', class: 'bb-pill-btn bb-pill-btn--primary' })
  const sheet = h('form', { class: 'bb-sheet', hidden: true, onSubmit: (e) => { e.preventDefault(); actions.submitSheet(sheetInput.value) } },
    sheetTitle,
    h('div', { class: 'bb-sheet__row' },
      sheetInput,
      h('button', { type: 'button', class: 'bb-pill-btn', onClick: () => actions.closeSheet() }, '취소'),
      sheetSubmit,
    ),
  )
  sheetInput.addEventListener('input', () => { sheetSubmit.disabled = !sheetInput.value.trim() })
  sheetInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      actions.closeSheet()
    } else if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) {
      e.preventDefault() // 한글 조합을 끝내는 Enter로는 보내지 않는다
    }
  })

  // ── 엉뚱하게: 리트리버 자판 ──
  const wildBox = h('div', { class: 'bb-wild', role: 'status', hidden: true })

  const el = h('div', { class: 'bb-map-controls' }, wildBox, menu, actionBar, linkBanner, sheet, shared, reopen)

  let shownSheet = null
  let shownWild = null
  function render(state, prev) {
    const map = state.map
    const node = map && state.mapSel ? map.nodes[state.mapSel] : null
    const showSheet = Boolean(state.mapSheet && map?.nodes[state.mapSheet.target])
    const showLink = !showSheet && Boolean(state.mapLinkFrom && map?.nodes[state.mapLinkFrom])
    const showActions = !showSheet && !showLink && Boolean(node)

    shared.hidden = !state.readOnly
    reopen.hidden = showSheet || showLink || showActions || Boolean(state.readOnly)
    actionBar.hidden = !showActions
    linkBanner.hidden = !showLink
    sheet.hidden = !showSheet

    if (showActions) {
      const isRoot = node.id === map.rootId
      const kids = childrenOf(map, node.id).length
      selLabel.textContent = node.label
      for (const btn of [growBtn, wildBtn, mineBtn, linkBtn, moreBtn]) btn.disabled = state.busy
      linkBtn.disabled = state.busy || isRoot
      moreBtn.setAttribute('aria-expanded', String(state.mapMoreOpen))
      foldItem.hidden = isRoot || kids === 0
      foldLabel.textContent = node.open ? '가지 접기' : '가지 펼치기'
      foldItem.querySelector('.bb-menu__icon').replaceChildren(icon(node.open ? 'fold' : 'unfold', { size: 18, stroke: 1.9 }))
      deleteItem.hidden = isRoot
    }
    menu.hidden = !(showActions && state.mapMoreOpen)

    if (showLink) linkText.textContent = `${withJosa(map.nodes[state.mapLinkFrom].label)} 이을 가지를 눌러 주세요`

    if (showSheet && state.mapSheet !== shownSheet) {
      const rename = state.mapSheet.mode === 'rename'
      sheetTitle.textContent = rename ? '이름 고치기' : '직접 쓰기 · 새 가지'
      sheetInput.placeholder = rename ? '가지 이름' : '떠오른 생각을 적어 보세요'
      sheetInput.value = rename ? map.nodes[state.mapSheet.target].label : ''
      sheetSubmit.textContent = rename ? '저장' : '추가'
      sheetSubmit.disabled = !sheetInput.value.trim()
      requestAnimationFrame(() => sheetInput.focus())
    }
    shownSheet = showSheet ? state.mapSheet : null

    if (state.mapWild !== shownWild) {
      shownWild = state.mapWild
      wildBox.hidden = !state.mapWild
      wildBox.replaceChildren(...(state.mapWild
        ? [h('span', { class: 'bb-wild__title' }, '엉뚱한 리트리버가 타이핑 중'), keyboard(state.mapWild.mash)]
        : []))
    }

    // 메뉴가 열리면 첫 항목으로, 닫히면 더보기 버튼으로 포커스를 옮긴다.
    if (prev && state.mapMoreOpen !== prev.mapMoreOpen && showActions) {
      requestAnimationFrame(() => (state.mapMoreOpen ? menu.querySelector('.bb-menu__item:not([hidden])') : moreBtn)?.focus())
    }
  }

  render(store.get())
  store.subscribe(render)
  return { el }
}
