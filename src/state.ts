import { PROTOCOLS } from './protocols/index'
import { setLang as setTextLang } from './lib/text'
import type { Category, Lang, Protocol } from './types'

export type ViewMode = 'network' | 'sequence'
export type Theme = 'light' | 'dark'
export type Speed = 0.5 | 1 | 1.5 | 2
export type ModalKind = 'search' | 'shortcuts' | null
export type PopoverKind = 'speed' | 'lang' | null
export type ChangeReason = 'state' | 'frame'

export interface AppState {
  protocolId: string
  category: 'all' | Category
  view: ViewMode
  theme: Theme
  lang: Lang
  speed: Speed
  sidebarOpen: boolean
  drawerOpen: boolean
  diagramOnly: boolean
  mode: 'overview' | 'step'
  stepIdx: number
  pktInStepIdx: number
  playing: boolean
  flightProgress: number
  inspectPktIdx: number | null
  modal: ModalKind
  popover: PopoverKind
}

const getInitialTheme = (): Theme => {
  try {
    const saved = localStorage.getItem('protocol-explorer:theme')
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

const getInitialLang = (): Lang => {
  try {
    const saved = localStorage.getItem('protocol-explorer:lang')
    if (saved === 'en' || saved === 'vi') return saved
  } catch {
    // ignore
  }
  return 'en'
}

const initialLang = getInitialLang()
setTextLang(initialLang)

export const state: AppState = {
  protocolId: PROTOCOLS[0].id,
  category: 'all',
  view: 'network',
  theme: getInitialTheme(),
  lang: initialLang,
  speed: 1,
  sidebarOpen: true,
  drawerOpen: false,
  diagramOnly: false,
  mode: 'overview',
  stepIdx: 0,
  pktInStepIdx: 0,
  playing: false,
  flightProgress: 0.55,
  inspectPktIdx: null,
  modal: null,
  popover: null,
}

type Listener = (reason: ChangeReason) => void
const listeners = new Set<Listener>()
export const subscribe = (fn: Listener) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

const emit = (reason: ChangeReason = 'state') => {
  for (const fn of listeners) fn(reason)
}

export const getProtocol = (): Protocol =>
  PROTOCOLS.find((p) => p.id === state.protocolId) ?? PROTOCOLS[0]

export const getFilteredProtocols = (): Protocol[] =>
  state.category === 'all' ? PROTOCOLS : PROTOCOLS.filter((p) => p.category === state.category)

/** Current active packet index in `protocol.packets`, or null when in overview or an empty step. */
export const getActivePacketIndex = (): number | null => {
  if (state.mode !== 'step') return null
  const p = getProtocol()
  const step = p.steps[state.stepIdx]
  if (!step || step.packets.length === 0) return null
  return step.packets[Math.min(state.pktInStepIdx, step.packets.length - 1)]
}

/** Max packet index currently revealed in the Packet Flow table. */
export const getMaxVisiblePacketIndex = (): number => {
  const p = getProtocol()
  if (state.mode === 'overview') return p.packets.length - 1
  let max = -1
  for (let i = 0; i <= state.stepIdx; i++) {
    const s = p.steps[i]
    if (!s) continue
    if (i < state.stepIdx) {
      for (const idx of s.packets) if (idx > max) max = idx
    } else {
      for (let j = 0; j <= state.pktInStepIdx && j < s.packets.length; j++) {
        if (s.packets[j] > max) max = s.packets[j]
      }
    }
  }
  return max
}

// ── Playback Animation Loop ──────────────────────────────────────────────────
let rafId = 0
let lastTs = 0

const stopLoop = () => {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  lastTs = 0
}

const tick = (ts: number) => {
  if (!state.playing) {
    stopLoop()
    return
  }
  if (!lastTs) lastTs = ts
  const dt = Math.min(100, ts - lastTs)
  lastTs = ts

  const p = getProtocol()
  const step = p.steps[state.stepIdx]
  if (!step) {
    state.playing = false
    stopLoop()
    emit('state')
    return
  }

  const hasPkts = step.packets.length > 0
  const durationMs = (hasPkts ? 1450 : 1850) / state.speed
  state.flightProgress += dt / durationMs

  if (state.flightProgress >= 1) {
    if (hasPkts && state.pktInStepIdx + 1 < step.packets.length) {
      state.pktInStepIdx++
      state.flightProgress = 0
      emit('state')
    } else if (state.stepIdx + 1 < p.steps.length) {
      state.stepIdx++
      state.pktInStepIdx = 0
      state.flightProgress = 0
      emit('state')
    } else {
      state.flightProgress = 1
      state.playing = false
      stopLoop()
      emit('state')
      return
    }
  } else {
    emit('frame')
  }

  rafId = requestAnimationFrame(tick)
}

const ensureLoop = () => {
  if (!rafId) {
    lastTs = 0
    rafId = requestAnimationFrame(tick)
  }
}

// ── State Actions ────────────────────────────────────────────────────────────
export const actions = {
  selectProtocol(id: string) {
    stopLoop()
    state.protocolId = id
    state.mode = 'step'
    state.stepIdx = 0
    state.pktInStepIdx = 0
    state.playing = true
    state.flightProgress = 0
    state.inspectPktIdx = null
    state.drawerOpen = false
    state.popover = null
    emit('state')
    ensureLoop()
  },

  setCategory(cat: 'all' | Category) {
    state.category = cat
    emit('state')
  },

  jumpToStep(stepIdx: number) {
    const p = getProtocol()
    const clamped = Math.max(0, Math.min(p.steps.length - 1, stepIdx))
    stopLoop()
    state.mode = 'step'
    state.stepIdx = clamped
    state.pktInStepIdx = 0
    state.playing = false
    state.flightProgress = 0.55
    state.inspectPktIdx = null
    state.drawerOpen = false
    emit('state')
  },

  play() {
    const p = getProtocol()
    if (state.inspectPktIdx !== null) state.inspectPktIdx = null
    if (state.mode === 'overview') {
      state.mode = 'step'
      state.stepIdx = 0
      state.pktInStepIdx = 0
      state.flightProgress = 0
    } else {
      const lastStep = p.steps.length - 1
      const lastPkt = Math.max(0, p.steps[lastStep].packets.length - 1)
      if (state.stepIdx === lastStep && state.pktInStepIdx >= lastPkt && state.flightProgress >= 1) {
        state.stepIdx = 0
        state.pktInStepIdx = 0
        state.flightProgress = 0
      } else if (state.flightProgress >= 1) {
        state.flightProgress = 0
      }
    }
    state.playing = true
    state.popover = null
    emit('state')
    ensureLoop()
  },

  pause() {
    state.playing = false
    stopLoop()
    emit('state')
  },

  togglePlay() {
    if (state.playing) actions.pause()
    else actions.play()
  },

  stepPacket() {
    const p = getProtocol()
    stopLoop()
    state.playing = false
    state.inspectPktIdx = null
    if (state.mode === 'overview') {
      state.mode = 'step'
      state.stepIdx = 0
      state.pktInStepIdx = 0
      state.flightProgress = 0.65
    } else {
      const step = p.steps[state.stepIdx]
      if (step && state.pktInStepIdx + 1 < step.packets.length) {
        state.pktInStepIdx++
        state.flightProgress = 0.65
      } else if (state.stepIdx + 1 < p.steps.length) {
        state.stepIdx++
        state.pktInStepIdx = 0
        state.flightProgress = 0.65
      } else {
        state.flightProgress = 1
      }
    }
    emit('state')
  },

  nextStep() {
    const p = getProtocol()
    if (state.mode === 'overview') {
      actions.jumpToStep(0)
      return
    }
    if (state.stepIdx + 1 < p.steps.length) {
      actions.jumpToStep(state.stepIdx + 1)
    }
  },

  prevStep() {
    if (state.mode === 'overview') return
    if (state.stepIdx > 0) {
      actions.jumpToStep(state.stepIdx - 1)
    } else {
      actions.reset()
    }
  },

  reset() {
    stopLoop()
    state.mode = 'overview'
    state.stepIdx = 0
    state.pktInStepIdx = 0
    state.playing = false
    state.flightProgress = 0.55
    state.inspectPktIdx = null
    state.popover = null
    emit('state')
  },

  setSpeed(sp: Speed) {
    state.speed = sp
    state.popover = null
    emit('state')
  },

  slowerSpeed() {
    const speeds: Speed[] = [0.5, 1, 1.5, 2]
    const i = speeds.indexOf(state.speed)
    if (i > 0) actions.setSpeed(speeds[i - 1])
  },

  fasterSpeed() {
    const speeds: Speed[] = [0.5, 1, 1.5, 2]
    const i = speeds.indexOf(state.speed)
    if (i < speeds.length - 1) actions.setSpeed(speeds[i + 1])
  },

  inspectPacket(idx: number) {
    const p = getProtocol()
    if (idx < 0 || idx >= p.packets.length) return
    stopLoop()
    state.playing = false
    state.inspectPktIdx = idx
    state.popover = null
    emit('state')
  },

  stepInspector(delta: number) {
    if (state.inspectPktIdx === null) return
    const p = getProtocol()
    const next = Math.max(0, Math.min(p.packets.length - 1, state.inspectPktIdx + delta))
    if (next !== state.inspectPktIdx) {
      state.inspectPktIdx = next
      emit('state')
    }
  },

  closeInspector() {
    if (state.inspectPktIdx !== null) {
      state.inspectPktIdx = null
      emit('state')
    }
  },

  setView(v: ViewMode) {
    state.view = v
    state.inspectPktIdx = null
    emit('state')
  },

  toggleView() {
    actions.setView(state.view === 'network' ? 'sequence' : 'network')
  },

  toggleSidebar() {
    state.sidebarOpen = !state.sidebarOpen
    emit('state')
  },

  setDrawerOpen(open: boolean) {
    state.drawerOpen = open
    emit('state')
  },

  toggleDiagramOnly() {
    state.diagramOnly = !state.diagramOnly
    emit('state')
  },

  setTheme(th: Theme) {
    state.theme = th
    document.documentElement.dataset.theme = th
    try {
      localStorage.setItem('protocol-explorer:theme', th)
    } catch {
      // ignore
    }
    emit('state')
  },

  toggleTheme() {
    actions.setTheme(state.theme === 'light' ? 'dark' : 'light')
  },

  setLang(l: Lang) {
    state.lang = l
    setTextLang(l)
    document.documentElement.lang = l
    state.popover = null
    try {
      localStorage.setItem('protocol-explorer:lang', l)
    } catch {
      // ignore
    }
    emit('state')
  },

  nextProtocol(delta: number) {
    const list = getFilteredProtocols()
    if (!list.length) return
    const cur = list.findIndex((p) => p.id === state.protocolId)
    const next = (cur + delta + list.length) % list.length
    actions.selectProtocol(list[next].id)
  },

  openModal(m: ModalKind) {
    state.modal = m
    state.popover = null
    emit('state')
  },

  closeModal() {
    if (state.modal !== null) {
      state.modal = null
      emit('state')
    }
  },

  togglePopover(pop: PopoverKind) {
    state.popover = state.popover === pop ? null : pop
    emit('state')
  },
}
