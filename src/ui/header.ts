import { UI, t } from '../lib/i18n'
import { actions, getProtocol, state } from '../state'
import { brandCubeSvg, esc, uiIcon } from './icons'

export function renderHeader(el: HTMLElement): void {
  const proto = getProtocol()
  const osiName = t(UI.osiNames[proto.osi])
  const langLabel = state.lang.toUpperCase()
  const boxes = [1, 2, 3, 4, 5, 6, 7]
    .map((n) => `<span class="osi-box${n === proto.osi ? ' active' : ''}" aria-current="${n === proto.osi}">${n}</span>`)
    .join('')

  el.innerHTML = `
    <div class="brand-group">
      <button class="mobile-menu-btn" type="button" data-act="open-drawer" title="${esc(t(UI.protocolsBtn))}">
        ${uiIcon.menu}
        <span>${esc(t(UI.protocolsBtn))}</span>
      </button>
      <div class="logo-frame" aria-hidden="true">
        <span class="corner tl"></span><span class="corner tr"></span>
        <span class="corner bl"></span><span class="corner br"></span>
        ${brandCubeSvg()}
      </div>
      <div class="brand-text">
        <h1>PROTOCOL <em>EXPLORER</em></h1>
        <p>${esc(t(UI.tagline))}</p>
      </div>
    </div>

    <div class="osi-strip" aria-label="${esc(t(UI.osiLayer))}">
      <div class="osi-head">
        <span class="osi-lbl">${esc(t(UI.osiLayer))}</span>
        <span class="osi-val">${esc(osiName)}</span>
      </div>
      <div class="osi-boxes">${boxes}</div>
    </div>

    <div class="topbar-actions">
      <button class="search-trigger" type="button" data-act="open-search">
        <span class="search-trigger-left">${uiIcon.search}<span>${esc(t(UI.searchPlaceholder))}</span></span>
        <span class="kbd-chip">Ctrl K</span>
      </button>

      <div class="btn-group view-btns">
        <button class="icon-btn sidebar-toggle-btn${state.sidebarOpen ? ' is-active' : ''}" type="button" data-act="toggle-sidebar" title="${esc(t(UI.tipSidebar))}">
          ${uiIcon.sidebar}
        </button>
        <button class="icon-btn${state.diagramOnly ? ' is-active' : ''}" type="button" data-act="toggle-diagram-only" title="${esc(t(state.diagramOnly ? UI.tipShowPanels : UI.tipDiagramOnly))}">
          ${uiIcon.diagramOnly}
        </button>
        <button class="icon-btn" type="button" data-act="toggle-fullscreen" title="${esc(t(UI.tipFullscreen))}">
          ${uiIcon.fullscreen}
        </button>
        <button class="icon-btn" type="button" data-act="open-shortcuts" title="${esc(t(UI.tipShortcuts))}">
          ${uiIcon.keyboard}
        </button>
      </div>

      <div class="credit-link" title="Designed by Yuriko">
        <span class="credit-top">${esc(t(UI.designedBy))}</span>
        <span class="credit-name">Yuriko</span>
      </div>

      <div class="lang-wrap">
        <button class="lang-btn" type="button" data-act="toggle-lang-menu" title="${esc(t(UI.tipLang))}" aria-expanded="${state.popover === 'lang'}">
          ${uiIcon.globe}
          <span>${langLabel}</span>
          ${uiIcon.chevDown}
        </button>
        ${
          state.popover === 'lang'
            ? `<div class="popover-menu" role="menu">
                <button class="popover-item${state.lang === 'en' ? ' active' : ''}" type="button" data-act="set-lang" data-val="en">
                  <span>EN · English</span>
                  ${state.lang === 'en' ? uiIcon.check : ''}
                </button>
                <button class="popover-item${state.lang === 'vi' ? ' active' : ''}" type="button" data-act="set-lang" data-val="vi">
                  <span>VI · Tiếng Việt</span>
                  ${state.lang === 'vi' ? uiIcon.check : ''}
                </button>
              </div>`
            : ''
        }
      </div>

      <div class="btn-group">
        <button class="icon-btn${state.theme === 'light' ? ' is-active' : ''}" type="button" data-act="set-theme" data-val="light" title="${esc(t(UI.tipLight))}">
          ${uiIcon.sun}
        </button>
        <button class="icon-btn${state.theme === 'dark' ? ' is-active' : ''}" type="button" data-act="set-theme" data-val="dark" title="${esc(t(UI.tipDark))}">
          ${uiIcon.moon}
        </button>
      </div>
    </div>
  `
}

export function bindHeaderEvents(el: HTMLElement): void {
  el.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')
    if (!btn) return
    e.stopPropagation()
    const act = btn.dataset.act
    if (act === 'open-drawer') actions.setDrawerOpen(true)
    else if (act === 'open-search') actions.openModal('search')
    else if (act === 'toggle-sidebar') actions.toggleSidebar()
    else if (act === 'toggle-diagram-only') actions.toggleDiagramOnly()
    else if (act === 'open-shortcuts') actions.openModal('shortcuts')
    else if (act === 'toggle-fullscreen') {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      else document.documentElement.requestFullscreen?.().catch(() => {})
    } else if (act === 'toggle-lang-menu') actions.togglePopover('lang')
    else if (act === 'set-lang') actions.setLang(btn.dataset.val === 'vi' ? 'vi' : 'en')
    else if (act === 'set-theme') actions.setTheme(btn.dataset.val === 'dark' ? 'dark' : 'light')
  })
}
