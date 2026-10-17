// 시작점. 화면 틀을 붙이고, 메인(js/main)과 팀(js/team) 흐름을 버튼에 잇는다.
// main/과 team/은 서로 import하지 않고 여기서만 만난다.
import { h } from './core/dom.js'
import { createStore } from './core/store.js'
import { load, save, remove } from './core/storage.js'
import { loadSession, keepSession } from './core/session.js'
import { apiGet } from './core/api.js'
import { createAiGate } from './core/aiGate.js'
import { applyTheme, watchSystemTheme } from './core/theme.js'
import { toast } from './ui/toast.js'
import { ghostMap, createTopBar } from './ui/shell.js'
import { createStartScreen } from './ui/startScreen.js'
import { createChat } from './ui/chat.js'
import { createComposer } from './ui/composer.js'
import { createResultViews } from './ui/resultCard.js'
import { QUOTES } from './ui/quotes.js'
import { createComboFlow } from './main/comboFlow.js'
import { createRandomFlow } from './team/randomFlow.js'
import { createMap } from './team/mindmap/model.js'
import { createMapView } from './team/mindmap/mapView.js'
import { isValidMap } from './team/archive.js'
import { createKeeper } from './team/keeper.js'
import { createArchiveDrawer } from './team/archiveDrawer.js'
import { initialPresenter, savePresenter } from './team/presenter.js'
import { decodeShare, SHARE_PREFIX } from './team/share.js'

// 발표 페이지(/slides)의 앱 화면이면 녹화 답 · 장면 틀기를 켠다. 평소에는 불러오지도 않는다. (js/demo/)
const demo = new URLSearchParams(window.location.search).get('demo') === '1'
  ? await import('./demo/demo.js').then((m) => m.startDemo())
  : null

applyTheme()
watchSystemTheme()

const NO_MAP_EDIT = { mapSel: null, mapBusy: null, mapLinkFrom: null, mapSheet: null, mapMoreOpen: false, mapWild: null }

const store = createStore({
  /** @type {'combo' | 'random' | null} 지금 고른 모드 */
  mode: null,
  /** 입력창 글 */
  draft: '',
  /** 채팅 메시지 (core/chatState.js 참고) */
  msgs: [],
  /** 메시지 id 순번 */
  seq: 0,
  /** AI 요청 중인지. 요청 중에는 버튼 입력을 받지 않는다. (core/aiGate.js) */
  busy: false,
  /** 시작화면 명언 번호. 새 아이디어를 누를 때마다 다음 명언으로 넘어간다. */
  quoteIdx: Math.floor(Math.random() * QUOTES.length),
  /** @type {string | null} /api/health가 알려 준 AI 이름 ('anthropic' | 'mock') */
  provider: null,
  /** @type {'chat' | 'map'} 채팅을 보는지 마인드맵을 보는지 */
  view: 'chat',
  /** 지금 아이디어의 마인드맵 (team/mindmap/model.js). 가장 새 결과 카드로 만든다. */
  map: null,
  mapTitle: '',
  /** @type {'combo' | 'random' | null} */
  mapKind: null,
  /** 새 마인드맵이 생겼는데 아직 안 열어 봤는지 (˅ 버튼이 반짝인다) */
  mapFresh: false,
  /** 마인드맵 가지 넓히기 상태 (team/mindmap/actions.js 참고) */
  ...NO_MAP_EDIT,
  /** 지금 아이디어를 보관함에 저장했으면 그 id (team/keeper.js) */
  savedId: null,
  /** 보관함 서랍이 열렸는지 */
  drawerOpen: false,
  /** 발표 모드 (team/presenter.js) */
  presenter: initialPresenter(),
  /** 공유 링크로 연 보기 전용 마인드맵인지. shared: 받은 아이디어 { kind, title, summary, map } */
  readOnly: false,
  shared: null,
  // 새로고침 전에 보던 대화와 마인드맵 (core/session.js)
  ...loadSession(isValidMap),
})

const gate = createAiGate(store)
const keeper = createKeeper(store, { storage: { load, save, remove }, notify: toast, resetView: { ...NO_MAP_EDIT, readOnly: false, shared: null } })
const openDrawer = () => store.set({ drawerOpen: true })
const combo = createComboFlow(store, { gate, notify: toast, pickWords: demo?.hooks.pickWords })
const random = createRandomFlow(store, { gate, topicMash: demo?.hooks.topicMash })
const flows = { combo, random }

function startMode(mode) {
  if (store.get().busy) return
  if (mode === 'combo') {
    combo.start()
  } else {
    random.start()
    composer.focus()
  }
}

const startScreen = createStartScreen(store, { onPick: startMode })
function showMap() {
  if (store.get().map) store.set({ view: 'map', mapFresh: false })
}

function closeMap() {
  store.set({ view: 'chat', ...NO_MAP_EDIT, mapBusy: store.get().mapBusy })
  topBar.focus()
}

const chat = createChat(store, {
  ...combo.renderers,
  ...random.renderers,
  ...createResultViews({
    showMap,
    save: () => keeper.toggleSave(),
    again: (msg) => flows[msg.kind].again(msg),
    retry: (msg) => flows[msg.flow].retry(msg),
  }),
}, ['busy', 'savedId', 'presenter'])
const composer = createComposer(store, {
  onChip: startMode,
  onStop: () => gate.stop(),
  onSubmit(text) {
    const { mode, busy } = store.get()
    if (busy) return
    if (mode === 'combo') combo.submitText(text)
    else if (mode === 'random') random.submitTopic(text)
    else return toast('먼저 단어 조합이나 랜덤 아이디어를 골라 주세요')
    store.set({ draft: '' })
  },
})

function resetIdea() {
  gate.stop()
  store.set((s) => ({
    mode: null, draft: '', msgs: [], quoteIdx: (s.quoteIdx + 1) % QUOTES.length,
    view: 'chat', map: null, mapTitle: '', mapKind: null, mapFresh: false, ...NO_MAP_EDIT,
    savedId: null, readOnly: false, shared: null,
  }))
}

const topBar = createTopBar(store, {
  onMenu: openDrawer,
  onNew: resetIdea,
  onShowMap: showMap,
})
const mapView = createMapView(store, {
  gate,
  notify: toast,
  onMenu: openDrawer,
  onSave: () => keeper.toggleSave(),
  onClose: closeMap,
  // 공유 링크: 내 보관함에 담으면 내 아이디어로 열린다. '새로 시작'은 링크를 떼고 원래 화면으로 돌아간다.
  onAdopt() {
    const id = keeper.adopt(store.get().shared)
    if (id && keeper.open(id)) toast('내 보관함에 담았어요')
  },
  onLeaveShared: () => window.location.replace(window.location.pathname),
  wildMash: demo?.hooks.wildMash,
})
const drawer = createArchiveDrawer(store, {
  keeper,
  notify: toast,
  onNew: resetIdea,
  onTogglePresenter() {
    const on = !store.get().presenter
    store.set({ presenter: on })
    savePresenter(on)
    toast(on ? '발표 모드를 켰어요' : '발표 모드를 껐어요')
  },
  appRoot: document.getElementById('app'),
})
const ghost = ghostMap()
const panel = h('section', { class: 'bb-panel', 'aria-label': '아이디어 채팅' }, topBar.el, startScreen.el, chat.el)

document.getElementById('app').append(ghost, mapView.el, panel, composer.el)
document.body.append(drawer.el)

// 새 결과 카드가 붙으면 그 아이디어로 마인드맵을 만든다. (메인 · 팀 결과 모두)
// main/은 team/을 모르므로, 결과 → 마인드맵 연결은 여기(app.js)에서만 한다. (기술 스펙 8.1)
store.subscribe((state, prev) => {
  if (state.msgs === prev.msgs) return
  const latest = state.msgs.findLast((msg) => msg.type === 'result')
  if (!latest || latest.id === state.map?.id) return
  queueMicrotask(() => store.set({
    map: createMap({ ...latest, fragments: latest.source?.fragments }),
    mapTitle: latest.idea.title,
    mapKind: latest.kind,
    mapFresh: true,
    savedId: null, // 새 아이디어는 아직 저장하지 않았다
    ...NO_MAP_EDIT,
  }))
})

// 채팅 ⇄ 마인드맵: 마인드맵을 볼 때는 채팅 패널이 아래로 내려가고 입력창이 숨는다.
function showView(state, prev) {
  if (prev && state.view === prev.view && Boolean(state.map) === Boolean(prev.map)) return
  const inMap = state.view === 'map' && Boolean(state.map)
  panel.classList.toggle('is-down', inMap)
  panel.inert = inMap
  composer.el.classList.toggle('is-hidden', inMap)
  composer.el.inert = inMap
  document.body.classList.toggle('in-map', inMap)
  ghost.hidden = Boolean(state.map)
}
showView(store.get())
store.subscribe(showView)

// 메시지가 없으면 시작화면, 있으면 채팅을 보여 준다.
function showPanel(state, prev) {
  const empty = state.msgs.length === 0
  if (prev && empty === (prev.msgs.length === 0)) return
  startScreen.el.hidden = !empty
  chat.el.hidden = empty
  if (empty) startScreen.fitQuote()
}
showPanel(store.get())
store.subscribe(showPanel)

// 지금 대화를 자동 저장한다. 공유 링크로 남의 마인드맵을 보는 동안은 저장하지 않는다.
keepSession(store, { skip: (state) => state.readOnly })

// 보기 전용에서 벗어나면 주소의 공유 조각(#s=…)을 뗀다.
store.subscribe((state, prev) => {
  if (prev.readOnly && !state.readOnly && window.location.hash.startsWith(SHARE_PREFIX)) {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }
})

// 주소에 공유 조각이 있으면 보기 전용으로 연다. (처음 열 때, 그리고 같은 탭에 링크를 붙여 넣었을 때)
async function openSharedFromHash() {
  if (!window.location.hash.startsWith(SHARE_PREFIX)) return
  const shared = await decodeShare(window.location.hash)
  if (!shared) return toast('공유 링크를 열지 못했어요. 링크가 잘렸는지 확인해 주세요.')
  gate.stop()
  store.set({
    ...NO_MAP_EDIT,
    readOnly: true,
    shared,
    drawerOpen: false,
    msgs: [],
    map: { ...shared.map, id: 'shared' },
    mapTitle: shared.title,
    mapKind: shared.kind,
    mapFresh: false,
    savedId: null,
    view: 'map',
  })
}
openSharedFromHash()
window.addEventListener('hashchange', openSharedFromHash)

demo?.attach(store)

apiGet('/health', { timeoutMs: 5000 })
  .then((health) => store.set({ provider: health.provider }))
  .catch(() => toast('서버에 연결하지 못했어요. 잠시 뒤 새로고침해 주세요.'))
