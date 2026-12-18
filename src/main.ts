import '@fontsource-variable/noto-sans-mono'
import './styles/theme.css'
import './styles/app.css'

import { UI, t } from './lib/i18n'
import { actions, getProtocol, state, subscribe } from './state'
import { bindDetailsEvents, renderDetailsPanel } from './ui/detailsPanel'
import { bindHeaderEvents, renderHeader } from './ui/header'
import { esc, uiIcon } from './ui/icons'
import { bindInspectorEvents, renderInspector } from './ui/inspector'
import { bindModalEvents, renderModal } from './ui/modals'
import { renderNetworkView, updateNetworkFlight } from './ui/networkView'
import { bindPacketTableEvents, handlePlaybackAction, renderPacketTable, renderPlaybackBar } from './ui/packetTable'
import { bindSequenceEvents, renderSequenceView, updateSequenceFlight } from './ui/sequenceView'
import { bindSidebarEvents, renderSidebar } from './ui/sidebar'

const root = document.getElementById('app')!

root.innerHTML = `
  <div class="shell">
    <header class="topbar" id="topbar"></header>
    <div class="drawer-backdrop" id="drawer-backdrop"></div>
    <main class="workspace" id="workspace">
      <aside class="panel sidebar-panel" id="sidebar"></aside>
      <section class="center-col">
        <div class="panel stage-panel">
          <div class="view-switcher" id="view-switcher">
            <button class="view-tab" type="button" data-view="network"></button>
            <button class="view-tab" type="button" data-view="sequence"></button>
          </div>
          <div id="stage-body" style="width:100%;height:100%"></div>
          <div class="floating-controls" id="floating-controls"></div>
        </div>
        <section class="panel packet-panel" id="packet-panel"></section>
      </section>
      <aside class="panel details-panel" id="details-panel"></aside>
    </main>
    <div class="mobile-playback" id="mobile-playback"></div>
    <div id="modal-root"></div>
  </div>
`

const topbarEl = document.getElementById('topbar')!
const drawerBackdropEl = document.getElementById('drawer-backdrop')!
const workspaceEl = document.getElementById('workspace')!
const sidebarEl = document.getElementById('sidebar')!
const viewSwitcherEl = document.getElementById('view-switcher')!
const stageBodyEl = document.getElementById('stage-body')!
const floatingCtrlEl = document.getElementById('floating-controls')!
const packetPanelEl = document.getElementById('packet-panel')!
const detailsPanelEl = document.getElementById('details-panel')!
const mobilePlaybackEl = document.getElementById('mobile-playback')!
const modalRootEl = document.getElementById('modal-root')!

function renderViewSwitcher() {
  const show = state.inspectPktIdx === null
  viewSwitcherEl.style.display = show ? 'inline-flex' : 'none'
  if (!show) return
  const netBtn = viewSwitcherEl.querySelector<HTMLButtonElement>('[data-view="network"]')!
  const seqBtn = viewSwitcherEl.querySelector<HTMLButtonElement>('[data-view="sequence"]')!
  netBtn.classList.toggle('active', state.view === 'network')
  seqBtn.classList.toggle('active', state.view === 'sequence')
  netBtn.innerHTML = `${uiIcon.network}<span>${esc(t(UI.viewNetwork))}</span>`
  seqBtn.innerHTML = `${uiIcon.sequence}<span>${esc(t(UI.viewSequence))}</span>`
}

let lastRenderedModal: typeof state.modal = null

function renderAll() {
  document.documentElement.dataset.theme = state.theme
  document.documentElement.lang = state.lang

  workspaceEl.classList.toggle('no-sidebar', !state.sidebarOpen)
  workspaceEl.classList.toggle('diagram-only', state.diagramOnly)
  drawerBackdropEl.classList.toggle('open', state.drawerOpen)

  renderHeader(topbarEl)
  renderSidebar(sidebarEl)
  renderViewSwitcher()

  if (state.inspectPktIdx !== null) {
    renderInspector(stageBodyEl)
  } else if (state.view === 'network') {
    renderNetworkView(stageBodyEl)
  } else {
    renderSequenceView(stageBodyEl)
  }

  floatingCtrlEl.innerHTML = state.diagramOnly ? renderPlaybackBar(true) : ''
  mobilePlaybackEl.innerHTML = renderPlaybackBar(true)
  renderPacketTable(packetPanelEl)
  renderDetailsPanel(detailsPanelEl)

  if (state.modal !== lastRenderedModal || state.modal === 'shortcuts') {
    renderModal(modalRootEl)
    lastRenderedModal = state.modal
  }
}

// Subscribe to store updates
subscribe((reason) => {
  if (reason === 'frame') {
    if (state.inspectPktIdx === null) {
      if (state.view === 'network') updateNetworkFlight(stageBodyEl)
      else updateSequenceFlight(stageBodyEl)
    }
    return
  }
  renderAll()
})

// Bind component events
bindHeaderEvents(topbarEl)
bindSidebarEvents(sidebarEl)
bindPacketTableEvents(packetPanelEl)
bindDetailsEvents(detailsPanelEl)
bindModalEvents(modalRootEl)
bindInspectorEvents(stageBodyEl)
bindSequenceEvents(stageBodyEl)

drawerBackdropEl.addEventListener('click', () => actions.setDrawerOpen(false))

viewSwitcherEl.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-view]')
  if (btn?.dataset.view === 'network' || btn?.dataset.view === 'sequence') {
    actions.setView(btn.dataset.view)
  }
})

for (const bar of [floatingCtrlEl, mobilePlaybackEl]) {
  bar.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    if (target.closest('[data-act="toggle-speed-menu"]')) e.stopPropagation()
    handlePlaybackAction(target)
  })
}

document.addEventListener('click', (e) => {
  if (state.popover && !(e.target as HTMLElement).closest('.popover-menu')) {
    actions.togglePopover(null)
  }
})

document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement
  const inInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    actions.openModal('search')
    return
  }

  if (e.key === 'Escape') {
    if (state.modal) {
      actions.closeModal()
      return
    }
    if (state.popover) {
      actions.togglePopover(null)
      return
    }
    if (state.drawerOpen) {
      actions.setDrawerOpen(false)
      return
    }
    if (state.inspectPktIdx !== null) {
      actions.closeInspector()
      return
    }
    if (state.mode === 'step') {
      actions.reset()
    }
    return
  }

  if (state.modal || inInput) return

  if (state.inspectPktIdx !== null) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      actions.stepInspector(-1)
      return
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      actions.stepInspector(1)
      return
    }
  }

  if (e.key === '/') {
    e.preventDefault()
    actions.openModal('search')
  } else if (e.key === '?') {
    e.preventDefault()
    actions.openModal('shortcuts')
  } else if (e.code === 'Space') {
    e.preventDefault()
    actions.togglePlay()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    actions.nextStep()
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    actions.prevStep()
  } else if (e.key === '[') {
    actions.slowerSpeed()
  } else if (e.key === ']') {
    actions.fasterSpeed()
  } else if (e.key >= '1' && e.key <= '9') {
    const idx = Number(e.key) - 1
    if (idx < getProtocol().steps.length) actions.jumpToStep(idx)
  } else {
    const k = e.key.toLowerCase()
    if (k === 's') actions.stepPacket()
    else if (k === 'v') actions.toggleView()
    else if (k === 'd') actions.toggleDiagramOnly()
    else if (k === 'l') actions.toggleSidebar()
    else if (k === 't') actions.toggleTheme()
    else if (k === 'n') actions.nextProtocol(1)
    else if (k === 'p') actions.nextProtocol(-1)
    else if (k === 'f') {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      else document.documentElement.requestFullscreen?.().catch(() => {})
    }
  }
})

// Initial render & auto-play default protocol
renderAll()
actions.play()
