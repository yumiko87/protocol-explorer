import type { NodeKind } from '../types'

export const esc = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export const fmtSize = (bytes: number): string =>
  bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`

// ── Brand Isometric Cube Logo ────────────────────────────────────────────────
export const brandCubeSvg = (): string => `
<svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">
  <g stroke="var(--bg)" stroke-width="1.2" stroke-linejoin="round" fill="var(--ink-strong)">
    <path d="M16 3 L28 10 L16 17 L4 10 Z" />
    <path d="M4 10 L16 17 L16 23 L4 16 Z" />
    <path d="M28 10 L16 17 L16 23 L28 16 Z" />
    <path d="M4 16.6 L16 23.6 L16 29.5 L4 22.5 Z" />
    <path d="M28 16.6 L16 23.6 L16 29.5 L28 22.5 Z" />
  </g>
</svg>`

// ── Crisp Monochrome UI Icons ────────────────────────────────────────────────
export const uiIcon = {
  search: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" width="15" height="15"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4.2 4.2" stroke-linecap="round"/></svg>`,
  sidebar: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" width="16" height="16"><rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><path d="M7.5 3.5v13"/><path d="M4.5 7h1.5M4.5 10h1.5M4.5 13h1.5"/></svg>`,
  diagramOnly: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" width="16" height="16"><rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><path d="M5 7h10v6H5z"/></svg>`,
  fullscreen: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" width="16" height="16"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  keyboard: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" width="16" height="16"><rect x="2" y="4.5" width="16" height="11" rx="1.5"/><path d="M5 8h1M8 8h1M11 8h1M14 8h1M5 11h1M8 11h4M14 11h1M6 13.5h8" stroke-linecap="round"/></svg>`,
  globe: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" width="15" height="15"><circle cx="10" cy="10" r="7.5"/><ellipse cx="10" cy="10" rx="3.4" ry="7.5"/><path d="M2.8 7.5h14.4M2.8 12.5h14.4"/></svg>`,
  sun: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" width="15" height="15"><circle cx="10" cy="10" r="3.6"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" stroke-linecap="round"/></svg>`,
  moon: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" width="15" height="15"><path d="M16.2 12.7A6.8 6.8 0 0 1 7.3 3.8a7 7 0 1 0 8.9 8.9z" stroke-linejoin="round"/></svg>`,
  menu: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" width="16" height="16"><path d="M3 5.5h14M3 10h14M3 14.5h14" stroke-linecap="round"/></svg>`,
  close: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" width="15" height="15"><path d="M5 5l10 10M15 5L5 15" stroke-linecap="round"/></svg>`,
  chevRight: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" width="13" height="13"><path d="M6 3.5L10.5 8 6 12.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chevLeft: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" width="13" height="13"><path d="M10 3.5L5.5 8 10 12.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chevDown: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" width="13" height="13"><path d="M3.5 6L8 10.5 12.5 6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  check: `<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" width="11" height="11"><path d="M2.5 7.2L5.6 10.2 11.5 3.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  play: `<svg viewBox="0 0 16 16" fill="currentColor" width="12" height="12"><path d="M4 2.8v10.4L13 8z"/></svg>`,
  pause: `<svg viewBox="0 0 16 16" fill="currentColor" width="12" height="12"><rect x="3.5" y="2.8" width="3" height="10.4" rx=".6"/><rect x="9.5" y="2.8" width="3" height="10.4" rx=".6"/></svg>`,
  reset: `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14"><path d="M3.5 9a5.5 5.5 0 1 0 1.6-3.9L3.5 6.8"/><path d="M3.5 3.5v3.3h3.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  network: `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" width="14" height="14"><path d="M9 2.5L15.5 6 9 9.5 2.5 6z"/><path d="M2.5 9l6.5 3.5L15.5 9M2.5 12l6.5 3.5L15.5 12" stroke-linecap="round"/></svg>`,
  sequence: `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" width="14" height="14"><path d="M4.5 3v12M13.5 3v12" stroke-dasharray="2 2"/><path d="M4.5 6.5h8.2M10.8 4.8l2 1.7-2 1.7M13.5 11.5H5.3M7.2 9.8l-2 1.7 2 1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  xLogo: `<svg viewBox="0 0 16 16" fill="currentColor" width="11" height="11"><path d="M12.6 1.5h2.2l-4.8 5.5L15.6 14.5h-4.4l-3.4-4.5-4 4.5H1.6l5.1-5.8L1.3 1.5h4.5l3.1 4.1zm-.8 11.7h1.2L5.2 2.7H3.9z"/></svg>`,
}

// ── Isometric Blueprint Node Illustrations (centered around 0,0) ─────────────
export function nodeIconSvg(kind: NodeKind): string {
  const s = `stroke="var(--iso-stroke)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`
  const top = `fill="var(--iso-fill-top)" ${s}`
  const left = `fill="var(--iso-fill)" ${s}`
  const right = `fill="var(--iso-fill-side)" ${s}`

  switch (kind) {
    case 'laptop':
      return `<g transform="translate(0,4)">
        <path d="M-24 -6 L-2 -34 L34 -14 L12 14 Z" ${left}/>
        <path d="M-19 -7 L-1 -29 L28 -13 L10 9 Z" fill="var(--card)" ${s}/>
        <path d="M-24 -6 L12 14 L-12 36 L-48 16 Z" ${top}/>
        <path d="M-22 -1 L4 13 L-8 24 L-34 10 Z" fill="var(--line-soft)" stroke="var(--iso-stroke)" stroke-width="1"/>
        <path d="M-24 22 L-14 28 L-18 32 L-28 26 Z" fill="var(--iso-fill-side)" stroke="var(--iso-stroke)" stroke-width="1"/>
        <path d="M-48 16 L-12 36 L-12 40 L-48 20 Z" ${right}/>
        <path d="M-12 36 L12 14 L12 18 L-12 40 Z" ${left}/>
      </g>`

    case 'router':
      return `<g>
        <path d="M12 -22 L12 -40" stroke="var(--iso-stroke)" stroke-width="2.2"/>
        <circle cx="12" cy="-42" r="2.6" fill="var(--iso-stroke)"/>
        <path d="M0 -24 L30 -8 L0 8 L-30 -8 Z" ${top}/>
        <path d="M-30 -8 L0 8 L0 24 L-30 8 Z" ${left}/>
        <path d="M0 8 L30 -8 L30 8 L0 24 Z" ${right}/>
        <path d="M-8 -10 L6 -3 M-12 -6 L2 1" stroke="var(--iso-stroke)" stroke-width="1.3"/>
        <circle cx="-22" cy="5" r="1.8" fill="var(--c-green)"/>
        <circle cx="-15" cy="9" r="1.8" fill="var(--iso-stroke)"/>
        <path d="M6 12 L24 3" stroke="var(--iso-stroke)" stroke-width="1.5"/>
      </g>`

    case 'cloud':
      return `<g transform="translate(0,4)">
        <path d="M-28 22 C-42 22 -50 12 -46 1 C-43 -8 -34 -12 -26 -11 C-23 -24 -9 -32 5 -29 C18 -27 26 -16 27 -5 C38 -5 46 4 45 14 C44 21 37 22 29 22 Z" ${top}/>
        <circle cx="2" cy="-3" r="13" fill="var(--card)" ${s}/>
        <ellipse cx="2" cy="-3" rx="6" ry="13" fill="none" ${s}/>
        <path d="M-11 -3 H15 M-8 -10 H12 M-8 4 H12" fill="none" stroke="var(--iso-stroke)" stroke-width="1.2"/>
      </g>`

    case 'server':
      return `<g>
        <path d="M0 -38 L28 -22 L0 -6 L-28 -22 Z" ${top}/>
        <path d="M-28 -22 L0 -6 L0 36 L-28 20 Z" ${left}/>
        <path d="M0 -6 L28 -22 L28 20 L0 36 Z" ${right}/>
        <path d="M-23 -11 L-5 -1 M-23 -2 L-5 8 M-23 7 L-5 17" stroke="var(--iso-stroke)" stroke-width="1.5"/>
        <circle cx="-21" cy="-14" r="1.4" fill="var(--c-green)"/>
        <circle cx="-21" cy="-5" r="1.4" fill="var(--iso-stroke)"/>
        <circle cx="-21" cy="4" r="1.4" fill="var(--c-amber)"/>
        <path d="M6 -2 L22 -11 M6 6 L22 -3 M6 14 L22 5" stroke="var(--iso-stroke)" stroke-width="1.2"/>
      </g>`

    case 'dns':
      return `<g>
        <g transform="translate(0,18)">
          <path d="M0 -13 L24 0 L0 13 L-24 0 Z" ${top}/>
          <path d="M-24 0 L0 13 L0 21 L-24 8 Z" ${left}/>
          <path d="M0 13 L24 0 L24 8 L0 21 Z" ${right}/>
        </g>
        <g transform="translate(0,0)">
          <path d="M0 -13 L24 0 L0 13 L-24 0 Z" ${top}/>
          <path d="M-24 0 L0 13 L0 21 L-24 8 Z" ${left}/>
          <path d="M0 13 L24 0 L24 8 L0 21 Z" ${right}/>
        </g>
        <g transform="translate(0,-18)">
          <path d="M0 -13 L24 0 L0 13 L-24 0 Z" ${top}/>
          <path d="M-24 0 L0 13 L0 21 L-24 8 Z" ${left}/>
          <path d="M0 13 L24 0 L24 8 L0 21 Z" ${right}/>
          <circle cx="-14" cy="10" r="1.5" fill="var(--c-green)"/>
        </g>
      </g>`

    case 'switch':
      return `<g>
        <path d="M0 -18 L34 0 L0 18 L-34 0 Z" ${top}/>
        <path d="M-34 0 L0 18 L0 30 L-34 12 Z" ${left}/>
        <path d="M0 18 L34 0 L34 12 L0 30 Z" ${right}/>
        <path d="M-14 -3 L10 -3 M6 -7 L11 -3 L6 1" fill="none" stroke="var(--iso-stroke)" stroke-width="1.4"/>
        <path d="M14 4 L-10 4 M-6 0 L-11 4 L-6 8" fill="none" stroke="var(--iso-stroke)" stroke-width="1.4"/>
        <path d="M6 17 h4 M14 13 h4 M22 9 h4" stroke="var(--c-green)" stroke-width="2"/>
      </g>`

    case 'ap':
      return `<g>
        <path d="M0 -14 L26 0 L0 14 L-26 0 Z" ${top}/>
        <path d="M-26 0 L0 14 L0 22 L-26 8 Z" ${left}/>
        <path d="M0 14 L26 0 L26 8 L0 22 Z" ${right}/>
        <path d="M-12 -18 A16 10 0 0 1 12 -18 M-18 -25 A24 14 0 0 1 18 -25" fill="none" stroke="var(--iso-stroke)" stroke-width="1.8"/>
        <circle cx="0" cy="-12" r="2.2" fill="var(--iso-stroke)"/>
      </g>`

    case 'nas':
      return `<g>
        <path d="M0 -34 L28 -18 L0 -2 L-28 -18 Z" ${top}/>
        <path d="M-28 -18 L0 -2 L0 32 L-28 16 Z" ${left}/>
        <path d="M0 -2 L28 -18 L28 16 L0 32 Z" ${right}/>
        <path d="M-20 -6 V18 M-12 -2 V22 M-4 3 V27" stroke="var(--iso-stroke)" stroke-width="1.5"/>
        <circle cx="8" cy="14" r="2" fill="var(--c-green)"/>
      </g>`

    case 'tv':
      return `<g>
        <path d="M-30 -24 L26 -8 L26 24 L-30 8 Z" ${top}/>
        <path d="M-25 -18 L21 -4 L21 18 L-25 4 Z" fill="var(--card)" ${s}/>
        <path d="M-2 16 V28 M-14 25 L10 31" stroke="var(--iso-stroke)" stroke-width="2"/>
      </g>`

    case 'plc':
      return `<g>
        <path d="M0 -30 L28 -14 L0 2 L-28 -14 Z" ${top}/>
        <path d="M-28 -14 L0 2 L0 32 L-28 16 Z" ${left}/>
        <path d="M0 2 L28 -14 L28 16 L0 32 Z" ${right}/>
        <rect x="-20" y="-4" width="12" height="10" transform="skewY(28)" fill="var(--card)" stroke="var(--iso-stroke)" stroke-width="1.2"/>
        <circle cx="-18" cy="16" r="1.6" fill="var(--c-green)"/>
        <circle cx="-11" cy="20" r="1.6" fill="var(--c-amber)"/>
      </g>`

    case 'phone':
      return `<g>
        <path d="M-14 -30 L14 -14 L14 30 L-14 14 Z" ${top}/>
        <path d="M-10 -22 L10 -10 L10 20 L-10 8 Z" fill="var(--card)" ${s}/>
        <circle cx="0" cy="18" r="2" fill="var(--iso-stroke)"/>
      </g>`

    case 'camera':
      return `<g>
        <path d="M-28 -8 L12 -24 L28 -12 L-12 4 Z" ${top}/>
        <path d="M-28 -8 L-12 4 L-12 20 L-28 8 Z" ${left}/>
        <path d="M-12 4 L28 -12 L28 4 L-12 20 Z" ${right}/>
        <circle cx="-20" cy="4" r="5" fill="var(--card)" ${s}/>
        <path d="M12 10 V24 H24" fill="none" stroke="var(--iso-stroke)" stroke-width="2"/>
      </g>`

    case 'proxy':
      return `<g>
        <path d="M0 -34 L26 -20 L0 -6 L-26 -20 Z" ${top}/>
        <path d="M-26 -20 L0 -6 L0 32 L-26 18 Z" ${left}/>
        <path d="M0 -6 L26 -20 L26 18 L0 32 Z" ${right}/>
        <path d="M-18 0 L-6 7 M-10 2 L-6 7 L-10 9" fill="none" stroke="var(--iso-stroke)" stroke-width="1.5"/>
        <path d="M8 8 L20 1 M16 0 L20 1 L17 6" fill="none" stroke="var(--iso-stroke)" stroke-width="1.5"/>
      </g>`

    case 'shield':
      return `<g>
        <path d="M0 -34 L26 -22 V2 C26 18 14 29 0 36 C-14 29 -26 18 -26 2 V-22 Z" ${top}/>
        <path d="M0 -24 V26 M-16 -6 H16" fill="none" stroke="var(--iso-stroke)" stroke-width="1.6"/>
        <circle cx="0" cy="-6" r="5" fill="var(--card)" ${s}/>
      </g>`

    case 'tower':
      return `<g>
        <path d="M0 -42 L26 -28 L0 -14 L-26 -28 Z" ${top}/>
        <path d="M-26 -28 L0 -14 L0 38 L-26 24 Z" ${left}/>
        <path d="M0 -14 L26 -28 L26 24 L0 38 Z" ${right}/>
        <path d="M-20 -12 L-6 -4 M-20 -2 L-6 6 M-20 8 L-6 16 M-20 18 L-6 26" stroke="var(--iso-stroke)" stroke-width="1.6"/>
        <circle cx="-18" cy="-16" r="1.4" fill="var(--c-green)"/>
        <circle cx="-18" cy="-6" r="1.4" fill="var(--c-green)"/>
      </g>`

    case 'clock':
      return `<g>
        <path d="M0 -32 L26 -18 L0 -4 L-26 -18 Z" ${top}/>
        <path d="M-26 -18 L0 -4 L0 28 L-26 14 Z" ${left}/>
        <path d="M0 -4 L26 -18 L26 14 L0 28 Z" ${right}/>
        <circle cx="13" cy="6" r="10" fill="var(--card)" ${s}/>
        <path d="M13 6 V1 M13 6 L17 9" stroke="var(--iso-stroke)" stroke-width="1.6"/>
      </g>`

    case 'key':
      return `<g>
        <path d="M0 -34 L26 -20 L0 -6 L-26 -20 Z" ${top}/>
        <path d="M-26 -20 L0 -6 L0 30 L-26 16 Z" ${left}/>
        <path d="M0 -6 L26 -20 L26 16 L0 30 Z" ${right}/>
        <circle cx="-13" cy="2" r="5" fill="var(--card)" ${s}/>
        <path d="M-8 5 L-3 8 V12 M-5 7 V10" fill="none" stroke="var(--iso-stroke)" stroke-width="1.5"/>
      </g>`

    case 'vm':
      return `<g>
        <path d="M0 -36 L32 -18 L0 0 L-32 -18 Z" fill="none" stroke="var(--iso-stroke)" stroke-width="1.3" stroke-dasharray="4 3"/>
        <path d="M-32 -18 V18 L0 36 L32 18 V-18" fill="none" stroke="var(--iso-stroke)" stroke-width="1.3" stroke-dasharray="4 3"/>
        <path d="M0 -24 L20 -13 L0 -2 L-20 -13 Z" ${top}/>
        <path d="M-20 -13 L0 -2 L0 21 L-20 10 Z" ${left}/>
        <path d="M0 -2 L20 -13 L20 10 L0 21 Z" ${right}/>
        <path d="M-14 -4 L-6 0 M-14 2 L-6 6" stroke="var(--c-active, var(--active))" stroke-width="1.6"/>
        <circle cx="10" cy="7" r="2.2" fill="var(--c-green)"/>
      </g>`

    case 'osd':
      return `<g>
        <path d="M0 -36 L26 -22 L0 -8 L-26 -22 Z" ${top}/>
        <path d="M-26 -22 L0 -8 L0 32 L-26 18 Z" ${left}/>
        <path d="M0 -8 L26 -22 L26 18 L0 32 Z" ${right}/>
        <path d="M-21 -12 L-4 -3 M-21 -3 L-4 6 M-21 6 L-4 15" stroke="var(--iso-stroke)" stroke-width="1.8"/>
        <circle cx="-20" cy="-15" r="1.5" fill="var(--c-teal)"/>
        <circle cx="-20" cy="-6" r="1.5" fill="var(--c-teal)"/>
        <circle cx="-20" cy="3" r="1.5" fill="var(--c-green)"/>
        <path d="M7 -4 L20 -11 M7 5 L20 -2 M7 14 L20 7" stroke="var(--iso-stroke)" stroke-width="1.2"/>
      </g>`
  }
}
