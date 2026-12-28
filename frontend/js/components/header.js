import { state, setState } from '../state.js';
import { getRouteMeta, navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatLongDate } from '../utils/escape.js';
import { resolveAppearanceMode, applyTheme, saveCachedTheme } from '../theme-manager.js';
import { api } from '../api.js';
import { showToast } from '../utils/toast.js';
import { logout } from '../auth.js';
import { renderAvatarHtml, hydrateAvatarImages, openAvatarEditorModal } from './avatar.js';

export function renderHeader() {
  const el = document.getElementById('top-header');
  if (!el) return;

  const meta = getRouteMeta(state.currentRoute);
  const user = state.user || {};
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const currentTheme = state.settings?.theme || {};
  const isDark = resolveAppearanceMode(currentTheme.appearanceMode || 'DARK') === 'dark';

  el.innerHTML = `
    <div class="header-left">
      <button type="button" class="btn-icon mobile-menu-btn" id="mobile-menu-btn" aria-label="Open navigation menu">
        ${icon('menu')}
      </button>
      <div class="header-title-wrap">
        <span class="header-breadcrumb">${escapeHtml(meta.groupLabel)}</span>
        <span class="header-title">${escapeHtml(meta.label)}</span>
      </div>
    </div>

    <div class="header-right">
      <span class="header-date" title="Active time zone: ${escapeHtml(tz)}">${escapeHtml(formatLongDate(new Date(), tz))}</span>

      <button type="button" class="btn-icon" id="quick-theme-btn" title="Switch to ${isDark ? 'Light' : 'Dark'} mode" aria-label="Switch theme mode">
        ${icon(isDark ? 'sun' : 'moon')}
      </button>

      <div class="user-menu-wrap">
        <button type="button" class="user-trigger" id="user-menu-trigger" aria-haspopup="menu" aria-expanded="false">
          ${renderAvatarHtml(user, { size: 32, fontSize: '0.8rem' })}
          <span class="user-trigger-name">${escapeHtml(user.displayName || 'Account')}</span>
        </button>

        <div class="user-dropdown" id="user-dropdown" role="menu">
          <div class="dropdown-header" style="display:flex;align-items:center;gap:10px;">
            ${renderAvatarHtml(user, { size: 38, fontSize: '0.9rem' })}
            <div style="min-width:0;">
              <strong>${escapeHtml(user.displayName || 'User')}</strong>
              <span>${escapeHtml(user.email || '')}</span>
            </div>
          </div>
          <button type="button" class="dropdown-item" data-dd-route="profile" role="menuitem">
            ${icon('user')}<span>View Profile</span>
          </button>
          <button type="button" class="dropdown-item" data-dd-route="profile" role="menuitem">
            ${icon('edit')}<span>Edit Profile</span>
          </button>
          <button type="button" class="dropdown-item" id="dd-change-pic" role="menuitem">
            ${icon('camera')}<span>Change Picture</span>
          </button>
          <button type="button" class="dropdown-item" data-dd-route="settings" role="menuitem">
            ${icon('settings')}<span>Settings</span>
          </button>
          <div class="divider" style="margin:6px 0;"></div>
          <button type="button" class="dropdown-item danger" id="dd-logout-btn" role="menuitem">
            ${icon('logOut')}<span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  `;

  hydrateAvatarImages(el);

  document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
    setState({ mobileSidebarOpen: !state.mobileSidebarOpen });
  });

  document.getElementById('quick-theme-btn')?.addEventListener('click', async () => {
    const base = state.settings?.theme || {};
    const nextMode = resolveAppearanceMode(base.appearanceMode || 'DARK') === 'dark' ? 'LIGHT' : 'DARK';
    const nextTheme = { ...base, appearanceMode: nextMode };
    applyTheme(nextTheme);
    saveCachedTheme(nextTheme);
    if (state.settings) {
      setState({ settings: { ...state.settings, theme: nextTheme } });
    }
    try {
      const saved = await api.put('/api/theme', nextTheme);
      saveCachedTheme(saved);
      setState({ settings: { ...state.settings, theme: saved } });
      showToast(`Switched to ${nextMode === 'DARK' ? 'Dark' : 'Light'} Mode`, 'success', 2200);
    } catch (err) {
      showToast(err.message || 'Theme changed locally, failed to sync to database.', 'error');
    }
  });

  const trigger = document.getElementById('user-menu-trigger');
  const dropdown = document.getElementById('user-dropdown');
  const closeDropdown = () => {
    dropdown?.classList.remove('open');
    trigger?.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', onDocClick);
  };
  const onDocClick = (e) => {
    if (!dropdown?.contains(e.target) && !trigger?.contains(e.target)) {
      closeDropdown();
    }
  };

  trigger?.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = dropdown.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(open));
    if (open) document.addEventListener('click', onDocClick);
    else document.removeEventListener('click', onDocClick);
  });

  dropdown?.querySelectorAll('[data-dd-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeDropdown();
      navigate(btn.getAttribute('data-dd-route'));
    });
  });

  document.getElementById('dd-change-pic')?.addEventListener('click', () => {
    closeDropdown();
    openAvatarEditorModal(() => {
      renderHeader();
      hydrateAvatarImages(document);
    });
  });

  document.getElementById('dd-logout-btn')?.addEventListener('click', logout);
}
