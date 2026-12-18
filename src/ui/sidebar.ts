import { PROTOCOLS } from '../protocols/index'
import { UI, t } from '../lib/i18n'
import { tx } from '../lib/text'
import { actions, getFilteredProtocols, state } from '../state'
import type { Category } from '../types'
import { esc, uiIcon } from './icons'

export function renderSidebar(el: HTMLElement): void {
  el.classList.toggle('drawer-open', state.drawerOpen)
  const prevTabScroll = el.querySelector<HTMLElement>('.cat-tabs')?.scrollLeft ?? 0

  const counts = {
    all: PROTOCOLS.length,
    core: PROTOCOLS.filter((p) => p.category === 'core').length,
    application: PROTOCOLS.filter((p) => p.category === 'application').length,
    security: PROTOCOLS.filter((p) => p.category === 'security').length,
    openstack: PROTOCOLS.filter((p) => p.category === 'openstack').length,
  }

  const tabs: { id: 'all' | Category; label: string; count: number }[] = [
    { id: 'all', label: t(UI.catAll), count: counts.all },
    { id: 'core', label: t(UI.catCore), count: counts.core },
    { id: 'application', label: t(UI.catApp), count: counts.application },
    { id: 'security', label: t(UI.catSec), count: counts.security },
    { id: 'openstack', label: t(UI.catOpenstack), count: counts.openstack },
  ]

  const filtered = getFilteredProtocols()
  const activeInList = filtered.some((p) => p.id === state.protocolId)

  const listHtml = filtered
    .map((p) => {
      const expanded = p.id === state.protocolId
      const stepsHtml = expanded
        ? `<div class="step-timeline">
            ${p.steps
              .map((s, idx) => {
                let cls = 'pending'
                if (state.mode === 'step') {
                  if (idx < state.stepIdx) cls = 'done'
                  else if (idx === state.stepIdx) cls = 'active'
                }
                return `
                  <button class="step-row ${cls}" type="button" data-step="${idx}">
                    <span class="step-badge">${cls === 'done' ? uiIcon.check : idx + 1}</span>
                    <span class="step-txt">
                      <div class="step-title">${esc(tx(s.title))}</div>
                      <div class="step-sub">${esc(tx(s.sub))}</div>
                    </span>
                  </button>`
              })
              .join('')}
          </div>`
        : ''

      return `
        <div class="proto-group${expanded ? ' expanded' : ''}" data-proto-card="${p.id}">
          <button class="proto-btn" type="button" data-proto="${p.id}" aria-expanded="${expanded}">
            <span class="proto-dot"></span>
            <span class="proto-meta">
              <div class="proto-name">${esc(p.name)}</div>
              <div class="proto-sub">${esc(tx(p.title))}</div>
            </span>
            <span class="proto-chev">${expanded ? uiIcon.chevDown : uiIcon.chevRight}</span>
          </button>
          ${stepsHtml}
        </div>`
    })
    .join('')

  el.innerHTML = `
    <div class="panel-header">
      <span class="panel-title">${esc(t(UI.internetProtocols))}</span>
      <button class="drawer-close-btn" type="button" data-act="close-drawer" aria-label="Close">
        ${uiIcon.close}
      </button>
    </div>
    <div class="cat-tabs" role="tablist">
      ${tabs
        .map(
          (tb) => `
          <button class="cat-tab${state.category === tb.id ? ' active' : ''}" type="button" role="tab" aria-selected="${state.category === tb.id}" data-cat="${tb.id}">
            <span>${esc(tb.label)}</span>
            <span class="cat-count">${tb.count}</span>
          </button>`,
        )
        .join('')}
    </div>
    <div class="proto-list">${listHtml}</div>
  `

  const newTabs = el.querySelector<HTMLElement>('.cat-tabs')
  if (newTabs) {
    newTabs.scrollLeft = prevTabScroll
    newTabs.querySelector<HTMLElement>('.cat-tab.active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }

  if (activeInList) {
    const activeEl = el.querySelector<HTMLElement>('.proto-group.expanded')
    activeEl?.scrollIntoView({ block: 'nearest' })
  }
}

export function bindSidebarEvents(el: HTMLElement): void {
  el.addEventListener(
    'wheel',
    (e) => {
      const tabsEl = (e.target as HTMLElement).closest<HTMLElement>('.cat-tabs')
      if (!tabsEl || tabsEl.scrollWidth <= tabsEl.clientWidth) return
      if (e.deltaY !== 0) {
        tabsEl.scrollLeft += e.deltaY
        e.preventDefault()
      }
    },
    { passive: false },
  )

  el.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    if (target.closest('[data-act="close-drawer"]')) {
      actions.setDrawerOpen(false)
      return
    }
    const catBtn = target.closest<HTMLElement>('[data-cat]')
    if (catBtn) {
      actions.setCategory((catBtn.dataset.cat ?? 'all') as 'all' | Category)
      return
    }
    const stepBtn = target.closest<HTMLElement>('[data-step]')
    if (stepBtn) {
      actions.jumpToStep(Number(stepBtn.dataset.step))
      return
    }
    const protoBtn = target.closest<HTMLElement>('[data-proto]')
    if (protoBtn?.dataset.proto) {
      actions.selectProtocol(protoBtn.dataset.proto)
    }
  })
}
