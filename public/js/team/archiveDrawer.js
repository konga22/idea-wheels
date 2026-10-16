// [팀 기능] 아이디어 보관함 서랍 (왼쪽에서 열린다)
// 머리: 제목 · 라이트/다크 바꾸기 · 닫기 / 찾기 / 보관한 아이디어 목록(고정 · 이름 바꾸기 · 지우기) / 발표 모드 / 새 아이디어
import { h, icon } from '../core/dom.js'
import { isDark, toggleTheme } from '../core/theme.js'
import { TITLE_MAX } from './archive.js'

const KIND_NAME = { combo: '단어 조합', random: '랜덤 아이디어' }
const dateText = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}월 ${d.getDate()}일`
}

/**
 * @param {ReturnType<typeof import('../core/store.js').createStore>} store  읽는 값: drawerOpen, savedId, presenter
 * @param {{
 *   keeper: ReturnType<typeof import('./keeper.js').createKeeper>,
 *   notify: (message: string) => void,
 *   onNew: () => void,
 *   onTogglePresenter: () => void,
 *   appRoot: HTMLElement,  서랍이 열린 동안 뒤 화면을 막는다 (inert)
 * }} deps
 */
export function createArchiveDrawer(store, { keeper, notify, onNew, onTogglePresenter, appRoot }) {
  const { archive } = keeper
  let query = ''
  let editing = null // 이름을 바꾸는 중인 아이디어 id
  let menuFor = null // ⋯ 메뉴가 열린 아이디어 id
  let opener = null // 닫을 때 포커스를 돌려줄 버튼

  const close = () => store.set({ drawerOpen: false })

  const themeBtn = h('button', { type: 'button', class: 'bb-drawer__icon-btn', onClick: () => { toggleTheme(); paintTheme() } })
  const closeBtn = h('button', { type: 'button', class: 'bb-drawer__icon-btn', 'aria-label': '보관함 닫기', onClick: close }, icon('close', { stroke: 1.9 }))
  const search = h('input', { id: 'bb-search', type: 'search', class: 'bb-drawer__search-input', placeholder: '보관함에서 찾기', autocomplete: 'off' })
  search.addEventListener('input', () => {
    query = search.value
    renderList()
  })
  const list = h('div', { class: 'bb-drawer__list' })
  const presenterKnob = h('span', { class: 'bb-switch', 'aria-hidden': 'true' }, h('span', { class: 'bb-switch__knob' }))
  const presenterBtn = h('button', { type: 'button', role: 'switch', class: 'bb-drawer__switch', onClick: () => onTogglePresenter() },
    h('span', { class: 'bb-drawer__switch-text' },
      h('span', { class: 'bb-drawer__switch-title' }, '발표 모드'),
      h('span', { class: 'bb-drawer__switch-desc' }, '만드는 중에 해독 과정을 그대로 보여 줘요'),
    ),
    presenterKnob,
  )

  const nav = h('nav', { class: 'bb-drawer', 'aria-label': '아이디어 보관함' },
    h('div', { class: 'bb-drawer__head' }, h('h2', { class: 'bb-drawer__title' }, '아이디어 보관함'), themeBtn, closeBtn),
    h('div', { class: 'bb-drawer__search' },
      icon('search', { size: 18, stroke: 1.9 }),
      h('label', { for: 'bb-search', class: 'visually-hidden' }, '보관함 검색'),
      search,
    ),
    list,
    presenterBtn,
    h('button', { type: 'button', class: 'bb-drawer__new', onClick: () => { close(); onNew() } }, icon('plus', { size: 18, stroke: 2 }), '새 아이디어'),
  )
  const scrim = h('button', { type: 'button', class: 'bb-scrim', 'aria-label': '보관함 닫기', tabindex: '-1', onClick: close })
  const el = h('div', { class: 'bb-drawer-root' }, scrim, nav)

  nav.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    if (editing || menuFor) {
      editing = null
      menuFor = null
      renderList()
    } else {
      close()
    }
  })

  function paintTheme() {
    const dark = isDark()
    themeBtn.setAttribute('aria-label', dark ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기')
    themeBtn.replaceChildren(icon(dark ? 'sun' : 'moon', { stroke: 1.8 }))
  }

  function renderList() {
    const items = archive.list(query)
    const current = store.get().savedId
    if (items.length === 0) {
      list.replaceChildren(h('p', { class: 'bb-drawer__empty' },
        query ? `‘${query}’에 맞는 아이디어가 없어요.` : '아직 보관한 아이디어가 없어요. 마음에 드는 아이디어를 저장해 보세요.'))
      return
    }
    list.replaceChildren(
      h('span', { class: 'bb-drawer__section' }, '보관한 아이디어'),
      ...items.map((entry) => item(entry, entry.id === current)),
    )
  }

  function item(entry, isCurrent) {
    if (editing === entry.id) return renameForm(entry)
    const more = h('button', {
      type: 'button',
      class: 'bb-drawer__more',
      'aria-label': `${entry.title} 더보기`,
      'aria-expanded': String(menuFor === entry.id),
      onClick: () => {
        menuFor = menuFor === entry.id ? null : entry.id
        renderList()
        list.querySelector(`[data-menu="${entry.id}"] button`)?.focus()
      },
    }, icon('more', { size: 18, stroke: 3.4 }))

    return h('div', { class: ['bb-drawer__item', isCurrent && 'is-current'] },
      h('button', {
        type: 'button',
        class: 'bb-drawer__open',
        onClick: () => {
          if (keeper.open(entry.id)) close()
        },
      },
        h('span', { class: 'bb-drawer__item-title' }, entry.pinned && icon('pin', { size: 14, stroke: 2, className: 'bb-drawer__pin' }), entry.title),
        h('span', { class: 'bb-drawer__meta' },
          h('span', { class: ['bb-drawer__dot', `bb-drawer__dot--${entry.kind}`] }),
          `${KIND_NAME[entry.kind]} · ${dateText(entry.updatedAt)}`,
        ),
      ),
      more,
      menuFor === entry.id && h('div', { class: 'bb-drawer__menu', role: 'menu', 'data-menu': entry.id },
        h('button', { type: 'button', role: 'menuitem', onClick: () => act(() => archive.update(entry.id, { pinned: !entry.pinned })) },
          entry.pinned ? '고정 풀기' : '맨 위에 고정'),
        h('button', { type: 'button', role: 'menuitem', onClick: () => { editing = entry.id; menuFor = null; renderList(); list.querySelector('.bb-drawer__rename input')?.focus() } },
          '이름 바꾸기'),
        h('button', { type: 'button', role: 'menuitem', class: 'is-danger', onClick: () => remove(entry) }, '지우기'),
      ),
    )
  }

  function renameForm(entry) {
    const input = h('input', { type: 'text', value: entry.title, maxlength: TITLE_MAX, 'aria-label': '새 이름', autocomplete: 'off' })
    return h('form', {
      class: 'bb-drawer__rename',
      onSubmit: (e) => {
        e.preventDefault()
        const title = input.value.trim()
        if (!title) return
        editing = null
        act(() => archive.update(entry.id, { title }))
        if (store.get().savedId === entry.id) store.set({ mapTitle: title })
      },
    },
      input,
      h('button', { type: 'button', class: 'bb-pill-btn', onClick: () => { editing = null; renderList() } }, '취소'),
      h('button', { type: 'submit', class: 'bb-pill-btn bb-pill-btn--primary' }, '저장'),
    )
  }

  function act(fn) {
    menuFor = null
    const res = fn()
    if (res && !res.ok) notify('보관함을 고치지 못했어요')
    renderList()
  }

  function remove(entry) {
    archive.remove(entry.id)
    if (store.get().savedId === entry.id) store.set({ savedId: null })
    menuFor = null
    notify('보관함에서 지웠어요')
    renderList()
  }

  function render(state, prev) {
    presenterBtn.setAttribute('aria-checked', String(Boolean(state.presenter)))
    const open = Boolean(state.drawerOpen)
    if (prev && open === Boolean(prev.drawerOpen) && state.savedId === prev.savedId) return
    el.classList.toggle('is-open', open)
    nav.inert = !open
    appRoot.inert = open
    if (open && !(prev?.drawerOpen)) {
      opener = document.activeElement
      query = ''
      search.value = ''
      editing = null
      menuFor = null
      paintTheme()
      renderList()
      requestAnimationFrame(() => closeBtn.focus())
    } else if (open) {
      renderList()
    } else if (prev?.drawerOpen) {
      opener?.focus?.()
    }
  }

  render(store.get())
  store.subscribe(render)
  return { el }
}
