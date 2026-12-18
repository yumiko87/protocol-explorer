import { UI, fmtPacketOf, fmtStepOf, t } from '../lib/i18n'
import { tx } from '../lib/text'
import { actions, getActivePacketIndex, getProtocol, state } from '../state'
import { esc, fmtSize, uiIcon } from './icons'

export function renderDetailsPanel(el: HTMLElement): void {
  const proto = getProtocol()

  if (state.mode === 'overview') {
    el.innerHTML = `
      <div class="panel-header">
        <span class="panel-title">${esc(t(UI.protocolOverview))}</span>
      </div>
      <div class="details-body">
        <div class="ov-title-row">
          <h2>${esc(proto.name)}</h2>
          <span class="active-pill">${esc(t(UI.activeBadge))}</span>
        </div>
        <div class="ov-sub">${esc(tx(proto.title))}</div>
        <p class="ov-text">${esc(tx(proto.overview))}</p>
        <div class="facts-table">
          ${proto.facts
            .map(
              (f) => `
              <div class="fact-row">
                <div class="fact-k">${esc(tx(f.k))}</div>
                <div class="fact-v">${esc(tx(f.v))}</div>
              </div>`,
            )
            .join('')}
        </div>
      </div>
    `
    return
  }

  const step = proto.steps[state.stepIdx]
  if (!step) return
  const activePktIdx = getActivePacketIndex()
  const pkt = activePktIdx !== null ? proto.packets[activePktIdx] : null
  const fromNode = pkt ? proto.nodes.find((n) => n.id === pkt.from) : null
  const toNode = pkt ? proto.nodes.find((n) => n.id === pkt.to) : null

  const pktCardHtml = pkt && activePktIdx !== null
    ? `
      <button class="step-pkt-card" type="button" data-inspect-pkt="${activePktIdx}" style="border-left-color: var(--c-${pkt.color})" title="${esc(t(UI.clickToInspect))}">
        <div class="step-pkt-top">
          <span class="step-pkt-tag" style="background: var(--c-${pkt.color})">${esc(pkt.label)}</span>
          <span class="step-pkt-route">${esc(tx(fromNode?.label) || pkt.from)} → ${esc(tx(toNode?.label) || pkt.to)}</span>
        </div>
        ${
          pkt.preview?.length
            ? `<div class="step-pkt-lines">${pkt.preview.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`
            : ''
        }
        <div class="step-pkt-foot">
          ${esc(fmtPacketOf(activePktIdx + 1, proto.packets.length))} · ${esc(pkt.proto)} · ${esc(fmtSize(pkt.size ?? pkt.layers.reduce((n, l) => n + l.bytes.length, 0)))}
        </div>
      </button>`
    : `<div class="ov-sub" style="margin-top:12px">${esc(t(UI.noPacketsInStep))}</div>`

  el.innerHTML = `
    <div class="panel-header">
      <span class="panel-title">${esc(t(UI.stepDetails))}</span>
      <button class="back-btn" type="button" data-act="back-overview">
        ${uiIcon.chevLeft}
        <span>${esc(t(UI.overviewBack))}</span>
      </button>
    </div>
    <div class="details-body">
      <div class="step-counter">${esc(fmtStepOf(state.stepIdx + 1, proto.steps.length))}</div>
      <h3 class="step-detail-h">${esc(tx(step.title))}</h3>
      <div class="ov-sub">${esc(tx(step.sub))}</div>
      <p class="ov-text">${esc(tx(step.text))}</p>
      ${pktCardHtml}
      ${
        step.facts?.length
          ? `<div class="facts-table">
              ${step.facts
                .map(
                  (f) => `
                  <div class="fact-row">
                    <div class="fact-k">${esc(tx(f.k))}</div>
                    <div class="fact-v">${esc(tx(f.v))}</div>
                  </div>`,
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `
}

export function bindDetailsEvents(el: HTMLElement): void {
  el.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    if (target.closest('[data-act="back-overview"]')) {
      actions.reset()
      return
    }
    const pktBtn = target.closest<HTMLElement>('[data-inspect-pkt]')
    if (pktBtn) {
      actions.inspectPacket(Number(pktBtn.dataset.inspectPkt))
    }
  })
}
