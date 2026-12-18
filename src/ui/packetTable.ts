import { UI, t } from '../lib/i18n'
import { tx } from '../lib/text'
import { actions, getActivePacketIndex, getMaxVisiblePacketIndex, getProtocol, state, type Speed } from '../state'
import { esc, fmtSize, uiIcon } from './icons'

export function renderPlaybackBar(upPopover = false): string {
  const speeds: Speed[] = [0.5, 1, 1.5, 2]
  const atStartOverview = state.mode === 'overview'
  return `
    <div class="playback-bar">
      <div class="speed-wrap">
        <button class="ctrl-btn" type="button" data-act="toggle-speed-menu" aria-expanded="${state.popover === 'speed'}">
          <span>${state.speed}×</span>
          ${uiIcon.chevDown}
        </button>
        ${
          state.popover === 'speed'
            ? `<div class="popover-menu${upPopover ? ' up' : ''}" role="menu">
                ${speeds
                  .map(
                    (sp) => `
                    <button class="popover-item${state.speed === sp ? ' active' : ''}" type="button" data-act="set-speed" data-val="${sp}">
                      <span>${sp}×</span>
                      ${state.speed === sp ? uiIcon.check : ''}
                    </button>`,
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>
      <button class="ctrl-btn icon-only" type="button" data-act="prev-step" title="${esc(t(UI.scPrevStep))}" ${atStartOverview ? 'disabled' : ''}>
        ${uiIcon.chevLeft}
      </button>
      <button class="ctrl-btn primary" type="button" data-act="toggle-play">
        ${state.playing ? uiIcon.pause : uiIcon.play}
        <span>${esc(t(state.playing ? UI.pause : UI.play))}</span>
      </button>
      <button class="ctrl-btn" type="button" data-act="step-pkt">${esc(t(UI.step))}</button>
      <button class="ctrl-btn icon-only" type="button" data-act="reset" title="${esc(t(UI.reset))}">
        ${uiIcon.reset}
      </button>
    </div>
  `
}

export function handlePlaybackAction(target: HTMLElement): boolean {
  const btn = target.closest<HTMLElement>('[data-act]')
  if (!btn) return false
  const act = btn.dataset.act
  if (act === 'toggle-speed-menu') {
    actions.togglePopover('speed')
    return true
  }
  if (act === 'set-speed') {
    actions.setSpeed(Number(btn.dataset.val) as Speed)
    return true
  }
  if (act === 'prev-step') {
    actions.prevStep()
    return true
  }
  if (act === 'toggle-play') {
    actions.togglePlay()
    return true
  }
  if (act === 'step-pkt') {
    actions.stepPacket()
    return true
  }
  if (act === 'reset') {
    actions.reset()
    return true
  }
  return false
}

export function renderPacketTable(el: HTMLElement): void {
  const proto = getProtocol()
  const activeIdx = getActivePacketIndex()
  const maxVisible = getMaxVisiblePacketIndex()

  const legendHtml = proto.legend
    .map(
      (item) => `
      <span class="legend-item">
        <span class="legend-dot" style="background: var(--c-${item.color})"></span>
        <span>${esc(tx(item.label))}</span>
      </span>`,
    )
    .join('')

  const noteHtml = proto.legendNote ? `<span class="legend-note">${esc(tx(proto.legendNote))}</span>` : ''

  const rowsHtml = proto.packets
    .slice(0, maxVisible + 1)
    .map((pkt, i) => {
      const sizeBytes = pkt.size ?? pkt.layers.reduce((n, l) => n + l.bytes.length, 0)
      const isActive = activeIdx === i
      const isInspected = state.inspectPktIdx === i
      return `
        <tr class="${isActive ? 'active' : ''}${isInspected ? ' inspected' : ''}" data-pkt-row="${i}">
          <td><span class="pkt-no-pill" style="background: var(--c-${pkt.color})">${i + 1}</span></td>
          <td>${pkt.t.toFixed(3)}s</td>
          <td>${esc(pkt.src)}</td>
          <td>${esc(pkt.dst)}</td>
          <td>${esc(pkt.proto)}</td>
          <td>
            <span>${esc(pkt.info)}</span>
            ${pkt.lost ? `<span class="lost-pill">${esc(t(UI.lost))}</span>` : ''}
          </td>
          <td class="col-size">${esc(fmtSize(sizeBytes))}</td>
        </tr>`
    })
    .join('')

  el.innerHTML = `
    <div class="packet-header">
      <div class="packet-header-left">
        <span class="panel-title">${esc(t(UI.packetFlow))}</span>
        <div class="legend-list">${legendHtml}${noteHtml}</div>
      </div>
      ${renderPlaybackBar(false)}
    </div>
    <div class="packet-table-wrap">
      <table class="packet-table">
        <thead>
          <tr>
            <th>${esc(t(UI.colNo))}</th>
            <th>${esc(t(UI.colTime))}</th>
            <th>${esc(t(UI.colSource))}</th>
            <th>${esc(t(UI.colDest))}</th>
            <th>${esc(t(UI.colProto))}</th>
            <th>${esc(t(UI.colInfo))}</th>
            <th class="col-size">${esc(t(UI.colSize))}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `

  const focusRow = el.querySelector<HTMLElement>('tr.active, tr.inspected')
  focusRow?.scrollIntoView({ block: 'nearest' })
}

export function bindPacketTableEvents(el: HTMLElement): void {
  el.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    if (target.closest('[data-act="toggle-speed-menu"]')) e.stopPropagation()
    if (handlePlaybackAction(target)) return
    const row = target.closest<HTMLElement>('[data-pkt-row]')
    if (row) {
      actions.inspectPacket(Number(row.dataset.pktRow))
    }
  })
}
