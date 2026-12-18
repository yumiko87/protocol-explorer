import { UI, t } from '../lib/i18n'
import { tx } from '../lib/text'
import { actions, getActivePacketIndex, getMaxVisiblePacketIndex, getProtocol, state } from '../state'
import { esc } from './icons'

export function getSequenceLanes(proto = getProtocol()) {
  if (proto.lanes?.length) {
    return proto.lanes
      .map((id) => proto.nodes.find((n) => n.id === id))
      .filter((n): n is NonNullable<typeof n> => !!n)
  }
  const used = new Set<string>()
  for (const p of proto.packets) {
    used.add(p.from)
    used.add(p.to)
  }
  return proto.nodes.filter((n) => used.has(n.id))
}

export function renderSequenceView(el: HTMLElement): void {
  const proto = getProtocol()
  const lanes = getSequenceLanes(proto)
  const laneCount = Math.max(2, lanes.length)
  const colWidth = Math.max(155, Math.min(230, Math.floor(740 / laneCount)))
  const leftPad = 145
  const svgW = leftPad + laneCount * colWidth + 30
  const laneX = new Map<string, number>()
  lanes.forEach((n, idx) => laneX.set(n.id, leftPad + idx * colWidth + colWidth / 2))

  const activeIdx = getActivePacketIndex()
  const maxVisible = getMaxVisiblePacketIndex()
  const rowH = 44
  const stepHeaderH = 26
  const topY = 64

  // Group packets in step order
  let y = topY
  const groupsSvg: string[] = []
  const seenPkts = new Set<number>()

  proto.steps.forEach((step, sIdx) => {
    const visiblePkts = step.packets.filter((pi) => pi <= maxVisible && !seenPkts.has(pi))
    if (visiblePkts.length === 0) return
    const firstT = proto.packets[visiblePkts[0]].t
    groupsSvg.push(`
      <g class="seq-step-hdr">
        <line x1="12" y1="${y}" x2="${svgW - 12}" y2="${y}" stroke="var(--line-soft)" stroke-width="1"/>
        <text x="16" y="${y + 16}" font-size="10" font-weight="700" fill="var(--ink-soft)">STEP ${sIdx + 1} · ${esc(tx(step.title))}</text>
        <text x="16" y="${y + 30}" font-size="10" fill="var(--ink-muted)">${firstT.toFixed(3)}s</text>
      </g>`)
    y += stepHeaderH

    visiblePkts.forEach((pi) => {
      seenPkts.add(pi)
      const pkt = proto.packets[pi]
      const x1 = laneX.get(pkt.from) ?? leftPad
      const x2Raw = laneX.get(pkt.to) ?? leftPad + colWidth
      const x2 = pkt.lost ? x1 + (x2Raw - x1) * 0.56 : x2Raw
      const dir = x2 >= x1 ? 1 : -1
      const y1 = y + 8
      const y2 = y + 26
      const color = `var(--c-${pkt.color})`
      const isActive = pi === activeIdx
      const midX = (x1 + x2) / 2
      const midY = (y1 + y2) / 2
      const lbl = pkt.lost ? `${pkt.label} · ${t(UI.lost)}` : pkt.label
      const badgeW = Math.max(78, Math.min(180, lbl.length * 7.2 + 18))

      groupsSvg.push(`
        <g class="seq-arrow-row${isActive ? ' active' : ''}" data-seq-pkt="${pi}">
          <text x="16" y="${y1 + 4}" font-size="10" fill="var(--ink-muted)">${pkt.t.toFixed(3)}s</text>
          <circle cx="${x1}" cy="${y1}" r="3.5" fill="${color}"/>
          <line class="seq-line" data-x1="${x1}" data-y1="${y1}" data-x2="${x2}" data-y2="${y2}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${isActive ? 2.5 : 1.8}" ${pkt.lost ? 'stroke-dasharray="4 3"' : ''}/>
          ${
            pkt.lost
              ? `<g transform="translate(${x2}, ${y2})">
                  <circle r="7" fill="var(--c-red)"/>
                  <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
                </g>`
              : `<path class="seq-head" d="M${x2 - dir * 8} ${y2 - 5} L${x2} ${y2} L${x2 - dir * 8} ${y2 + 3}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
          }
          <g transform="translate(${midX}, ${midY})">
            <rect class="seq-badge-bg" x="${-badgeW / 2}" y="-10" width="${badgeW}" height="19" rx="2" fill="var(--card)" stroke="${color}" stroke-width="${isActive ? 1.8 : 1.1}"/>
            <text x="0" y="3" text-anchor="middle" font-size="9.5" font-weight="700" fill="${isActive ? color : 'var(--ink-strong)'}">${esc(lbl)}</text>
          </g>
        </g>`)
      y += rowH
    })
  })

  const svgH = Math.max(240, y + 24)
  const lanesSvg = lanes
    .map((n) => {
      const lx = laneX.get(n.id)!
      return `
        <g>
          <text x="${lx}" y="24" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink-strong)">${esc(tx(n.label))}</text>
          ${n.sub ? `<text x="${lx}" y="40" text-anchor="middle" font-size="10.5" fill="var(--ink-soft)">${esc(tx(n.sub))}</text>` : ''}
          <line x1="${lx}" y1="50" x2="${lx}" y2="${svgH - 12}" stroke="var(--line-mid)" stroke-width="1.2" stroke-dasharray="4 4"/>
        </g>`
    })
    .join('')

  el.innerHTML = `
    <div class="sequence-wrap">
      <svg class="seq-svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
        ${lanesSvg}
        ${groupsSvg.join('')}
      </svg>
    </div>
  `

  updateSequenceFlight(el)

  const activeRow = el.querySelector<SVGGElement>('.seq-arrow-row.active')
  if (activeRow) {
    activeRow.scrollIntoView({ block: 'nearest' })
  }
}

export function updateSequenceFlight(el: HTMLElement): void {
  const activeRow = el.querySelector<SVGGElement>('.seq-arrow-row.active')
  if (!activeRow || !state.playing) return
  const line = activeRow.querySelector<SVGLineElement>('.seq-line')
  if (!line) return
  const x1 = Number(line.dataset.x1)
  const y1 = Number(line.dataset.y1)
  const x2 = Number(line.dataset.x2)
  const y2 = Number(line.dataset.y2)
  const f = Math.max(0.05, Math.min(1, state.flightProgress))
  line.setAttribute('x2', (x1 + (x2 - x1) * f).toFixed(1))
  line.setAttribute('y2', (y1 + (y2 - y1) * f).toFixed(1))
}

export function bindSequenceEvents(el: HTMLElement): void {
  el.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-seq-pkt]')
    if (row) {
      actions.inspectPacket(Number(row.dataset.seqPkt))
    }
  })
}
