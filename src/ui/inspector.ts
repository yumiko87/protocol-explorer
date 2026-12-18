import { UI, t } from '../lib/i18n'
import { tx } from '../lib/text'
import { actions, getProtocol, state } from '../state'
import { esc, fmtSize, uiIcon } from './icons'

interface SpanInfo {
  layerIdx: number
  fieldIdx: number
  start: number
  end: number
}

export function renderInspector(el: HTMLElement): void {
  const proto = getProtocol()
  const pktIdx = state.inspectPktIdx
  if (pktIdx === null) return
  const pkt = proto.packets[pktIdx]
  if (!pkt) return

  const totalFrameBytes = pkt.layers.reduce((n, l) => n + l.bytes.length, 0)
  const shownSize = pkt.size ?? totalFrameBytes
  const vantage = tx(pkt.vantage ?? proto.vantage)

  // Compute byte offsets for every layer & field
  const allBytes: { byte: number; color: string; spanId: string }[] = []
  const spans: SpanInfo[] = []
  let offset = 0

  pkt.layers.forEach((l, li) => {
    let fieldOff = offset
    l.fields.forEach((f, fi) => {
      const start = fieldOff
      const end = fieldOff + f.len
      if (f.len > 0) {
        spans.push({ layerIdx: li, fieldIdx: fi, start, end })
      }
      for (let k = start; k < end; k++) {
        allBytes.push({
          byte: l.bytes[k - offset],
          color: `var(--c-${l.color})`,
          spanId: `s-${li}-${fi}`,
        })
      }
      fieldOff = end
    })
    offset += l.bytes.length
  })

  // Proportional stacked bar
  const barSegs = pkt.layers
    .map((l, li) => {
      const pct = totalFrameBytes ? (l.bytes.length / totalFrameBytes) * 100 : 0
      return `<div class="ins-bar-seg" style="width:${pct.toFixed(2)}%; background: var(--c-${l.color})" data-jump-layer="${li}" title="${esc(l.name)}: ${l.bytes.length} B"></div>`
    })
    .join('')

  const barLabels = pkt.layers
    .map((l) => {
      const pct = totalFrameBytes ? Math.max(8, (l.bytes.length / totalFrameBytes) * 100) : 10
      return `<div class="ins-bar-lbl" style="flex: ${pct.toFixed(2)} 1 0"><strong>${esc(l.short ?? l.name)}</strong><small>${l.bytes.length}</small></div>`
    })
    .join('')

  // Layer field tree
  const treeHtml = pkt.layers
    .map((l, li) => {
      let cur = 0
      const fieldsHtml = l.fields
        .map((f, fi) => {
          const spanId = `s-${li}-${fi}`
          cur += f.len
          return `
            <div class="ins-field" data-span="${spanId}">
              <div class="ins-field-name">${esc(tx(f.name))}</div>
              <div class="ins-field-val">
                <span>${esc(f.value)}</span>
                ${f.example ? `<span class="eg-badge">${esc(t(UI.egBadge))}</span>` : ''}
                ${f.desc ? `<div class="ins-field-desc">${esc(tx(f.desc))}</div>` : ''}
              </div>
            </div>`
        })
        .join('')

      return `
        <div class="ins-layer" id="ins-layer-${li}">
          <div class="ins-layer-head" style="border-left-color: var(--c-${l.color})">
            <span>${esc(l.name)} · ${l.bytes.length} bytes</span>
            ${l.summary ? `<span class="ins-layer-summary">${esc(l.summary)}</span>` : ''}
          </div>
          ${fieldsHtml}
        </div>`
    })
    .join('')

  // 16-byte-per-row hex dump + ASCII
  const rowsHtml: string[] = []
  for (let row = 0; row < allBytes.length; row += 16) {
    const slice = allBytes.slice(row, row + 16)
    const offStr = row.toString(16).padStart(4, '0')
    const hexCells = slice
      .map((item, j) => {
        const hx = item.byte < 0 ? '··' : item.byte.toString(16).padStart(2, '0')
        return `<span class="hx-b" data-idx="${row + j}" data-span="${item.spanId}" style="color:${item.color}">${hx}</span>`
      })
      .join('')
    const asciiCells = slice
      .map((item, j) => {
        const ch = item.byte < 0 ? '·' : item.byte >= 0x20 && item.byte <= 0x7e ? String.fromCharCode(item.byte) : '.'
        return `<span class="hx-a" data-idx="${row + j}" data-span="${item.spanId}" style="color:${item.color}">${esc(ch)}</span>`
      })
      .join('')
    rowsHtml.push(`
      <div class="hx-row">
        <span class="hx-off">${offStr}</span>
        <span class="hx-bytes">${hexCells}</span>
        <span class="hx-ascii">${asciiCells}</span>
      </div>`)
  }

  el.innerHTML = `
    <div class="inspector">
      <div class="ins-head">
        <div class="ins-head-left">
          <span class="ins-no-badge" style="background: var(--c-${pkt.color})">${pktIdx + 1}</span>
          <div>
            <div class="ins-title">${esc(pkt.label)}${pkt.lost ? ` <span class="lost-pill">${esc(t(UI.lost))}</span>` : ''}</div>
            <div class="ins-meta">${pkt.t.toFixed(3)}s · ${esc(pkt.src)} → ${esc(pkt.dst)} · ${esc(pkt.proto)} · ${esc(fmtSize(shownSize))}</div>
          </div>
        </div>
        <div class="ins-nav">
          <button class="ctrl-btn icon-only" type="button" data-act="ins-prev" ${pktIdx === 0 ? 'disabled' : ''}>${uiIcon.chevLeft}</button>
          <button class="ctrl-btn icon-only" type="button" data-act="ins-next" ${pktIdx >= proto.packets.length - 1 ? 'disabled' : ''}>${uiIcon.chevRight}</button>
          <button class="ctrl-btn icon-only" type="button" data-act="ins-close" title="${esc(t(UI.scInsClose))}">${uiIcon.close}</button>
        </div>
      </div>

      <div class="ins-vantage">${esc(vantage)}</div>

      <div class="ins-bar-wrap">
        <div class="ins-bar">${barSegs}</div>
        <div class="ins-bar-labels">${barLabels}</div>
      </div>

      <div class="ins-split">
        <div class="ins-tree">${treeHtml}</div>
        <div class="ins-hex">
          <div class="ins-hex-title">${esc(t(UI.bytesTitle))}<span>${totalFrameBytes} ${esc(t(UI.inThisFrame))}</span></div>
          ${rowsHtml.join('')}
        </div>
      </div>

      <div class="ins-foot">
        <span><span class="eg-badge">${esc(t(UI.egBadge))}</span> ${esc(t(UI.egLegend))}</span>
        <span><code>··</code> ${esc(t(UI.unknownLegend))}</span>
      </div>
    </div>
  `
}

let activeSpan: string | null = null
function highlightSpan(root: HTMLElement, spanId: string | null) {
  if (activeSpan === spanId) return
  if (activeSpan) {
    root.querySelectorAll(`[data-span="${activeSpan}"]`).forEach((n) => n.classList.remove('active', 'hl'))
  }
  activeSpan = spanId
  if (spanId) {
    root.querySelectorAll<HTMLElement>(`[data-span="${spanId}"]`).forEach((n) => {
      if (n.classList.contains('ins-field')) n.classList.add('active')
      else n.classList.add('hl')
    })
  }
}

export function bindInspectorEvents(el: HTMLElement): void {
  el.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    const btn = target.closest<HTMLElement>('[data-act]')
    if (btn) {
      if (btn.dataset.act === 'ins-prev') actions.stepInspector(-1)
      else if (btn.dataset.act === 'ins-next') actions.stepInspector(1)
      else if (btn.dataset.act === 'ins-close') actions.closeInspector()
      return
    }
    const seg = target.closest<HTMLElement>('[data-jump-layer]')
    if (seg) {
      el.querySelector(`#ins-layer-${seg.dataset.jumpLayer}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    const spanEl = target.closest<HTMLElement>('[data-span]')
    if (spanEl?.dataset.span) {
      highlightSpan(el, spanEl.dataset.span)
    }
  })

  el.addEventListener('mouseover', (e) => {
    const spanEl = (e.target as HTMLElement).closest<HTMLElement>('[data-span]')
    highlightSpan(el, spanEl?.dataset.span ?? null)
  })

  el.addEventListener('mouseleave', () => {
    highlightSpan(el, null)
  })
}
