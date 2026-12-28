import { BRAND, NAV_GROUPS } from '../config.js';
import { state, setState, persistNavState } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { logout } from '../auth.js';

const SCROLL_KEY = 'mode365_sidebar_scroll';
let mounted = false;
let savedScrollTop = 0;

function readStoredScroll() {
  try {
    const v = Number(sessionStorage.getItem(SCROLL_KEY));
    return Number.isFinite(v) && v >= 0 ? v : 0;
  } catch { return 0; }
}

function writeStoredScroll(pos) {
  savedScrollTop = Math.max(0, Math.round(pos || 0));
  try { sessionStorage.setItem(SCROLL_KEY, String(savedScrollTop)); } catch {}
}

function updateActiveItems(el) {
  el.querySelectorAll('.nav-item[data-route]').forEach((btn) => {
    const isActive = btn.getAttribute('data-route') === state.currentRoute;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-current', isActive ? 'page' : 'false');
  });
  const expandBtn = el.querySelector('#sidebar-expand-btn');
  if (expandBtn) expandBtn.style.display = state.sidebarCollapsed ? '' : 'none';
}

function mountSidebar(el) {
  const groupsHtml = NAV_GROUPS.map((group) => {
    const isCollapsed = state.expandedGroups[group.id] === false;
    const itemsHtml = group.items.map((item) => {
      const isActive = state.currentRoute === item.id;
      const statusBadge = item.live
        ? '<span class="nav-phase-dot" title="Active module"></span>'
        : `<span class="nav-phase-pill" title="Planned for Phase ${item.phase}">P${item.phase}</span>`;
      return `
        <button type="button"
                class="nav-item${isActive ? ' active' : ''}"
                data-route="${escapeHtml(item.id)}"
                title="${escapeHtml(item.label)}"
                aria-current="${isActive ? 'page' : 'false'}">
          ${icon(item.icon)}
          <span class="nav-label">${escapeHtml(item.label)}</span>
          ${statusBadge}
        </button>
      `;
    }).join('');

    return `
      <div class="nav-group${isCollapsed ? ' collapsed' : ''}" data-group="${escapeHtml(group.id)}">
        <button type="button" class="nav-group-header" data-toggle-group="${escapeHtml(group.id)}" aria-expanded="${!isCollapsed}">
          <span>${escapeHtml(group.label)}</span>
          ${icon('chevronDown', 'nav-group-chevron')}
        </button>
        <div class="nav-group-items">${itemsHtml}</div>
      </div>
    `;
  }).join('');

  el.innerHTML = `
    <div class="sidebar-brand">
      <a href="/dashboard" class="brand-link" data-route="dashboard">
        <img src="${BRAND.logo}" alt="${BRAND.name}" class="brand-logo">
        <div class="brand-text">
          <span class="brand-name" style="letter-spacing:0.12em;">${BRAND.name}</span>
          <span class="brand-tagline">${BRAND.shortTagline}</span>
        </div>
      </a>
      <button type="button" class="btn-icon sidebar-collapse-btn" id="sidebar-collapse-btn" aria-label="Collapse sidebar" title="Collapse sidebar">
        ${icon('panelLeftClose')}
      </button>
    </div>

    <nav class="sidebar-scroll" id="sidebar-scroll-nav" aria-label="${BRAND.name} Modules">
      ${groupsHtml}
    </nav>

    <div class="sidebar-footer">
      <button type="button" class="nav-item" id="sidebar-expand-btn" title="Expand sidebar" style="${state.sidebarCollapsed ? '' : 'display:none;'}">
        ${icon('panelLeftOpen')}
        <span class="nav-label">Expand</span>
      </button>
      <button type="button" class="nav-item" id="sidebar-logout-btn" title="Sign out">
        ${icon('logOut')}
        <span class="nav-label">Sign Out</span>
      </button>
    </div>
  `;

  const scrollEl = el.querySelector('#sidebar-scroll-nav');
  savedScrollTop = readStoredScroll();
  if (scrollEl) {
    scrollEl.scrollTop = savedScrollTop;
    scrollEl.addEventListener('scroll', () => {
      writeStoredScroll(scrollEl.scrollTop);
    }, { passive: true });
  }

  el.querySelectorAll('[data-route]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (scrollEl) writeStoredScroll(scrollEl.scrollTop);
      navigate(btn.getAttribute('data-route'));
    });
  });

  el.querySelectorAll('[data-toggle-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const groupId = btn.getAttribute('data-toggle-group');
      const nextExpanded = !(state.expandedGroups[groupId] !== false);
      const next = { ...state.expandedGroups, [groupId]: nextExpanded };
      setState({ expandedGroups: next });
      persistNavState();
      const groupEl = el.querySelector(`.nav-group[data-group="${groupId}"]`);
      if (groupEl) groupEl.classList.toggle('collapsed', !nextExpanded);
      btn.setAttribute('aria-expanded', String(nextExpanded));
      if (scrollEl) scrollEl.scrollTop = savedScrollTop;
    });
  });

  el.querySelector('#sidebar-collapse-btn')?.addEventListener('click', () => {
    if (scrollEl) writeStoredScroll(scrollEl.scrollTop);
    setState({ sidebarCollapsed: true });
    persistNavState();
    syncShellClasses();
    updateActiveItems(el);
    if (scrollEl) scrollEl.scrollTop = savedScrollTop;
  });

  el.querySelector('#sidebar-expand-btn')?.addEventListener('click', () => {
    if (scrollEl) writeStoredScroll(scrollEl.scrollTop);
    setState({ sidebarCollapsed: false });
    persistNavState();
    syncShellClasses();
    updateActiveItems(el);
    if (scrollEl) scrollEl.scrollTop = savedScrollTop;
  });

  el.querySelector('#sidebar-logout-btn')?.addEventListener('click', logout);
  mounted = true;
}

export function renderSidebar() {
  const el = document.getElementById('sidebar');
  if (!el) return;
  if (!mounted || !el.querySelector('#sidebar-scroll-nav')) {
    mountSidebar(el);
    return;
  }
  // Never recreate the sidebar DOM on route change — strictly preserve scrollTop!
  updateActiveItems(el);
  const scrollEl = el.querySelector('#sidebar-scroll-nav');
  if (scrollEl && Math.abs(scrollEl.scrollTop - savedScrollTop) > 1) {
    scrollEl.scrollTop = savedScrollTop;
  }
}

export function syncShellClasses() {
  const shell = document.getElementById('app-shell');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (!shell) return;
  shell.classList.toggle('sidebar-collapsed', !!state.sidebarCollapsed);
  shell.classList.toggle('mobile-sidebar-open', !!state.mobileSidebarOpen);
  if (backdrop) {
    backdrop.classList.toggle('open', !!state.mobileSidebarOpen);
  }
}
