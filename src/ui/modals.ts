import { PROTOCOLS } from '../protocols/index'
import { UI, t } from '../lib/i18n'
import { tx } from '../lib/text'
import { actions, state } from '../state'
import type { Txt } from '../types'
import { esc, uiIcon } from './icons'

const bothLangs = (v: Txt): string => (typeof v === 'string' ? v : `${v.en} ${v.vi}`)

interface SearchItem {
  kind: 'proto' | 'step'
  protoId: string
  stepIdx?: number
  key: string
  tag?: string
  sub: string
  cat?: string
  searchText: string
}

let searchQuery = ''
let searchIndex = 0
let cachedItems: SearchItem[] = []

function buildSearchIndex(): SearchItem[] {
  const items: SearchItem[] = []
  for (const p of PROTOCOLS) {
    items.push({
      kind: 'proto',
      protoId: p.id,
      key: p.name,
      sub: tx(p.title),
      cat: p.category,
      searchText: `${p.id} ${p.name} ${bothLangs(p.title)} ${p.category}`.toLowerCase(),
    })
  }
  for (const p of PROTOCOLS) {
    p.steps.forEach((s, si) => {
      items.push({
        kind: 'step',
        protoId: p.id,
        stepIdx: si,
        key: p.name,
        tag: `STEP ${si + 1}`,
        sub: `${tx(s.title)} · ${tx(s.sub)}`,
        searchText: `${p.name} ${bothLangs(s.title)} ${bothLangs(s.sub)} ${bothLangs(s.text)}`.toLowerCase(),
      })
    })
  }
  return items
}

function getFilteredSearch(): SearchItem[] {
  const all = buildSearchIndex()
  const q = searchQuery.trim().toLowerCase()
  if (!q) return all.filter((x) => x.kind === 'proto')
  return all.filter((x) => x.searchText.includes(q)).slice(0, 40)
}

function renderSearchRows(container: HTMLElement) {
  cachedItems = getFilteredSearch()
  if (searchIndex >= cachedItems.length) searchIndex = Math.max(0, cachedItems.length - 1)
  if (!cachedItems.length) {
    container.innerHTML = `<div class="search-row"><span class="search-row-sub">${esc(t(UI.searchNoResults))}</span></div>`
    return
  }
  container.innerHTML = cachedItems
    .map(
      (item, idx) => `
      <button class="search-row${idx === searchIndex ? ' selected' : ''}" type="button" data-sidx="${idx}">
        <span class="search-row-left">
          <span class="search-row-key">${esc(item.key)}${item.tag ? `<span class="search-step-tag">${esc(item.tag)}</span>` : ''}</span>
          <span class="search-row-sub">${esc(item.sub)}</span>
        </span>
        ${item.cat ? `<span class="search-cat">${esc(item.cat)}</span>` : ''}
      </button>`,
    )
    .join('')
}

function activateSearchItem(idx: number) {
  const item = cachedItems[idx]
  if (!item) return
  actions.selectProtocol(item.protoId)
  if (item.kind === 'step' && item.stepIdx !== undefined) {
    actions.jumpToStep(item.stepIdx)
  }
  actions.closeModal()
}

export function renderModal(el: HTMLElement): void {
  if (!state.modal) {
    el.innerHTML = ''
    searchQuery = ''
    searchIndex = 0
    return
  }

  if (state.modal === 'search') {
    el.innerHTML = `
      <div class="modal-backdrop" data-modal-bg="1">
        <div class="modal-box" role="dialog" aria-modal="true" aria-label="${esc(t(UI.searchPlaceholder))}">
          <div class="search-modal-head">
            ${uiIcon.search}
            <input class="search-input" id="search-modal-input" type="text" value="${esc(searchQuery)}" placeholder="${esc(t(UI.searchModalPlaceholder))}" autocomplete="off" />
            <button class="kbd-chip" type="button" data-act="close-modal">Esc</button>
          </div>
          <div class="search-results" id="search-results-list"></div>
          <div class="search-foot">
            <span><span class="kbd-chip">↑</span> <span class="kbd-chip">↓</span> ${esc(t(UI.searchMove))}</span>
            <span><span class="kbd-chip">Enter</span> ${esc(t(UI.searchOpen))}</span>
          </div>
        </div>
      </div>
    `
    const listEl = el.querySelector<HTMLElement>('#search-results-list')!
    renderSearchRows(listEl)
    const input = el.querySelector<HTMLInputElement>('#search-modal-input')
    setTimeout(() => input?.focus(), 0)
    return
  }

  // Keyboard shortcuts modal
  const row = (keysHtml: string, desc: string) =>
    `<div class="sc-row"><div class="sc-keys">${keysHtml}</div><div class="sc-desc">${esc(desc)}</div></div>`

  el.innerHTML = `
    <div class="modal-backdrop" data-modal-bg="1">
      <div class="modal-box wide" role="dialog" aria-modal="true" aria-label="${esc(t(UI.shortcutsTitle))}">
        <div class="shortcuts-head">
          <h2>${esc(t(UI.shortcutsTitle))}</h2>
          <button class="ctrl-btn icon-only" type="button" data-act="close-modal" aria-label="Close">${uiIcon.close}</button>
        </div>
        <div class="shortcuts-grid">
          <div class="sc-group">
            <h3>${esc(t(UI.scGroupPlayback))}</h3>
            ${row('<span class="kbd-chip">Space</span>', t(UI.scPlayPause))}
            ${row('<span class="kbd-chip">→</span>', t(UI.scNextStep))}
            ${row('<span class="kbd-chip">←</span>', t(UI.scPrevStep))}
            ${row('<span class="kbd-chip">S</span>', t(UI.scStepPkt))}
            ${row('<span class="kbd-chip">1</span> – <span class="kbd-chip">9</span>', t(UI.scStepNum))}
            ${row('<span class="kbd-chip">[</span> / <span class="kbd-chip">]</span>', t(UI.scSpeed))}
            ${row('<span class="kbd-chip">Esc</span>', t(UI.scOverview))}
          </div>
          <div>
            <div class="sc-group" style="margin-bottom:20px">
              <h3>${esc(t(UI.scGroupView))}</h3>
              ${row('<span class="kbd-chip">V</span>', t(UI.scViewToggle))}
              ${row('<span class="kbd-chip">D</span>', t(UI.scDiagramOnly))}
              ${row('<span class="kbd-chip">L</span>', t(UI.scListToggle))}
              ${row('<span class="kbd-chip">F</span>', t(UI.scFullscreen))}
              ${row('<span class="kbd-chip">T</span>', t(UI.scThemeToggle))}
            </div>
            <div class="sc-group">
              <h3>${esc(t(UI.scGroupInspector))}</h3>
              ${row('<span class="kbd-chip">←</span> / <span class="kbd-chip">→</span>', t(UI.scInsNav))}
              ${row('<span class="kbd-chip">Esc</span>', t(UI.scInsClose))}
            </div>
          </div>
          <div class="sc-group">
            <h3>${esc(t(UI.scGroupFind))}</h3>
            ${row('<span class="kbd-chip">Ctrl</span> + <span class="kbd-chip">K</span> / <span class="kbd-chip">/</span>', t(UI.scSearch))}
            ${row('<span class="kbd-chip">N</span> / <span class="kbd-chip">P</span>', t(UI.scNextPrevProto))}
            ${row('<span class="kbd-chip">?</span>', t(UI.scHelp))}
          </div>
        </div>
        <div class="shortcuts-foot">
          ${esc(t(UI.shortcutsPress))} <span class="kbd-chip">?</span> ${esc(t(UI.shortcutsAnytime))}
        </div>
      </div>
    </div>
  `
}

export function bindModalEvents(el: HTMLElement): void {
  el.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    if (target.dataset.modalBg || target.closest('[data-act="close-modal"]')) {
      actions.closeModal()
      return
    }
    const row = target.closest<HTMLElement>('[data-sidx]')
    if (row) {
      activateSearchItem(Number(row.dataset.sidx))
    }
  })

  el.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement
    if (input.id !== 'search-modal-input') return
    searchQuery = input.value
    searchIndex = 0
    const listEl = el.querySelector<HTMLElement>('#search-results-list')
    if (listEl) renderSearchRows(listEl)
  })

  el.addEventListener('keydown', (e) => {
    if (state.modal !== 'search') return
    const listEl = el.querySelector<HTMLElement>('#search-results-list')
    if (!listEl) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      searchIndex = Math.min(cachedItems.length - 1, searchIndex + 1)
      renderSearchRows(listEl)
      listEl.querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      searchIndex = Math.max(0, searchIndex - 1)
      renderSearchRows(listEl)
      listEl.querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter') {
      e.preventDefault()
      activateSearchItem(searchIndex)
    }
  })
}
