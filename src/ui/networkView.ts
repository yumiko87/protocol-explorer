import { tx } from '../lib/text'
import { getActivePacketIndex, getProtocol, state } from '../state'
import type { NodeDef, Packet, Protocol } from '../types'
import { esc, nodeIconSvg } from './icons'

function resolvePath(proto: Protocol, pkt: Packet): string[] {
  if (pkt.path && pkt.path.length >= 2) return pkt.path
  if (pkt.from === pkt.to) return [pkt.from]
  const adj = new Map<string, string[]>()
  for (const n of proto.nodes) adj.set(n.id, [])
  for (const [a, b] of proto.links) {
    adj.get(a)?.push(b)
    adj.get(b)?.push(a)
  }
  const prev = new Map<string, string | null>([[pkt.from, null]])
  const q = [pkt.from]
  while (q.length) {
    const cur = q.shift()!
    if (cur === pkt.to) {
      const out: string[] = []
      let p: string | null = cur
      while (p) {
        out.unshift(p)
        p = prev.get(p) ?? null
      }
      return out
    }
    for (const nxt of adj.get(cur) ?? []) {
      if (!prev.has(nxt)) {
        prev.set(nxt, cur)
        q.push(nxt)
      }
    }
  }
  return [pkt.from, pkt.to]
}

function pointAlongPath(pts: { x: number; y: number }[], t: number): { x: number; y: number } {
  if (pts.length === 0) return { x: 500, y: 300 }
  if (pts.length === 1) return pts[0]
  const segLens: number[] = []
  let total = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y)
    segLens.push(d)
    total += d
  }
  if (total === 0) return pts[0]
  let target = Math.max(0, Math.min(1, t)) * total
  for (let i = 0; i < segLens.length; i++) {
    const len = segLens[i]
    if (target <= len || i === segLens.length - 1) {
      const f = len > 0 ? target / len : 0
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * f,
      }
    }
    target -= len
  }
  return pts[pts.length - 1]
}

function labelOffsets(pos: NodeDef['labelPos'] = 'below') {
  if (pos === 'above') return { x: 0, y1: -62, y2: -46, anchor: 'middle' }
  if (pos === 'left') return { x: -56, y1: -4, y2: 14, anchor: 'end' }
  if (pos === 'right') return { x: 56, y1: -4, y2: 14, anchor: 'start' }
  return { x: 0, y1: 54, y2: 71, anchor: 'middle' }
}

export function renderNetworkView(el: HTMLElement): void {
  const proto = getProtocol()
  const nodeMap = new Map(proto.nodes.map((n) => [n.id, n]))
  const step = state.mode === 'step' ? proto.steps[state.stepIdx] : null
  const focusSet = new Set(step?.focus ?? [])

  const activeIdx = getActivePacketIndex()
  const activePkt = activeIdx !== null ? proto.packets[activeIdx] : null
  const activePathIds = activePkt ? resolvePath(proto, activePkt) : []
  const activeEdgeSet = new Set<string>()
  for (let i = 0; i < activePathIds.length - 1; i++) {
    const a = activePathIds[i]
    const b = activePathIds[i + 1]
    activeEdgeSet.add(`${a}|${b}`)
    activeEdgeSet.add(`${b}|${a}`)
  }

  const linksSvg = proto.links
    .map(([aId, bId]) => {
      const a = nodeMap.get(aId)
      const b = nodeMap.get(bId)
      if (!a || !b) return ''
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.hypot(dx, dy) || 1
      const pad = Math.min(44, dist * 0.25)
      const x1 = a.x + (dx / dist) * pad
      const y1 = a.y + (dy / dist) * pad
      const x2 = b.x - (dx / dist) * pad
      const y2 = b.y - (dy / dist) * pad
      const isAct = activePkt && activeEdgeSet.has(`${aId}|${bId}`)
      const stroke = isAct ? `var(--c-${activePkt.color})` : ''
      return `
        <line class="link-base" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" />
        ${
          isAct
            ? `<line class="link-active" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" style="stroke:${stroke}" />`
            : ''
        }`
    })
    .join('')

  const nodesSvg = proto.nodes
    .map((n) => {
      const lp = labelOffsets(n.labelPos)
      const focused = focusSet.has(n.id) || activePkt?.from === n.id || activePkt?.to === n.id
      return `
        <g class="node-group${focused ? ' focused' : ''}" transform="translate(${n.x}, ${n.y})">
          <ellipse class="node-ring" cx="0" cy="4" rx="52" ry="34" />
          <g class="node-icon-wrap">${nodeIconSvg(n.kind)}</g>
          <text class="node-label" x="${lp.x}" y="${lp.y1}" text-anchor="${lp.anchor}">${esc(tx(n.label))}</text>
          ${n.sub ? `<text class="node-sub" x="${lp.x}" y="${lp.y2}" text-anchor="${lp.anchor}">${esc(tx(n.sub))}</text>` : ''}
        </g>`
    })
    .join('')

  const previewHtml = activePkt?.preview?.length
    ? activePkt.preview
        .slice(0, 2)
        .map((line) => `<div>${esc(line)}</div>`)
        .join('')
    : `<div>${esc(activePkt?.info ?? '')}</div>`

  el.innerHTML = `
    <div class="network-wrap">
      <svg class="network-svg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="iso-grid" width="60" height="34.64" patternUnits="userSpaceOnUse">
            <path d="M30 0 L60 17.32 L30 34.64 L0 17.32 Z" fill="none" stroke="var(--grid-line)" stroke-width="1"/>
          </pattern>
        </defs>
        <rect width="1000" height="600" fill="url(#iso-grid)" />
        <g class="links-layer">${linksSvg}</g>
        <g class="nodes-layer">${nodesSvg}</g>
        <g id="net-flight" style="display: ${activePkt ? 'block' : 'none'}">
          <circle id="net-pkt-dot" cx="0" cy="0" r="8" fill="${activePkt ? `var(--c-${activePkt.color})` : 'var(--active)'}" stroke="var(--card)" stroke-width="2.5" />
          <g id="net-pkt-lost" style="display:none">
            <circle cx="0" cy="0" r="11" fill="var(--c-red)" />
            <path d="M-4 -4 L4 4 M4 -4 L-4 4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
          </g>
          <foreignObject id="net-pkt-card" x="0" y="0" width="215" height="84" class="pkt-callout">
            <div xmlns="http://www.w3.org/1999/xhtml" class="callout-box" style="border-color: ${activePkt ? `var(--c-${activePkt.color})` : 'var(--line)'}">
              <div class="callout-head" style="background: ${activePkt ? `var(--c-${activePkt.color})` : 'var(--active)'}">${esc(activePkt?.label ?? '')}${activePkt?.lost ? ' · LOST' : ''}</div>
              <div class="callout-body">${previewHtml}</div>
            </div>
          </foreignObject>
        </g>
      </svg>
    </div>
  `

  updateNetworkFlight(el)
}

export function updateNetworkFlight(el: HTMLElement): void {
  const flight = el.querySelector<SVGGElement>('#net-flight')
  if (!flight) return
  const proto = getProtocol()
  const activeIdx = getActivePacketIndex()
  const pkt = activeIdx !== null ? proto.packets[activeIdx] : null
  if (!pkt) {
    flight.style.display = 'none'
    return
  }
  flight.style.display = 'block'

  const nodeMap = new Map(proto.nodes.map((n) => [n.id, n]))
  const pts = resolvePath(proto, pkt)
    .map((id) => nodeMap.get(id))
    .filter((n): n is NodeDef => !!n)
    .map((n) => ({ x: n.x, y: n.y }))

  const rawT = state.flightProgress
  const effectiveT = pkt.lost ? Math.min(rawT, 0.52) : rawT
  const pos = pointAlongPath(pts, effectiveT)

  const dot = el.querySelector<SVGCircleElement>('#net-pkt-dot')
  const lostBadge = el.querySelector<SVGGElement>('#net-pkt-lost')
  const card = el.querySelector<SVGForeignObjectElement>('#net-pkt-card')

  if (dot) {
    dot.setAttribute('cx', pos.x.toFixed(1))
    dot.setAttribute('cy', pos.y.toFixed(1))
  }
  if (lostBadge) {
    const showLost = !!pkt.lost && rawT >= 0.48
    lostBadge.style.display = showLost ? 'block' : 'none'
    lostBadge.setAttribute('transform', `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`)
  }
  if (card) {
    const cx = Math.max(16, Math.min(770, pos.x - 107))
    const cy = pos.y > 160 ? pos.y - 96 : pos.y + 22
    card.setAttribute('x', cx.toFixed(1))
    card.setAttribute('y', Math.max(54, Math.min(506, cy)).toFixed(1))
  }
}
