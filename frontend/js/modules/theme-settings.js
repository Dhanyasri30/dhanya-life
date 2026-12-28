import { api } from '../api.js';
import { state, setState } from '../state.js';
import {
  READY_THEMES,
  INTERFACE_STYLES,
  DEFAULT_THEME,
  applyTheme,
  saveCachedTheme,
  parseCustomConfig,
  getResolvedPaletteColors,
  contrastRatio,
  pickAccessibleText
} from '../theme-manager.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { renderHeader } from '../components/header.js';

const COLOR_SLOTS = [
  ['background', 'Background Color'],
  ['sidebar', 'Sidebar Color'],
  ['primaryAccent', 'Primary Accent'],
  ['secondaryAccent', 'Secondary Accent'],
  ['button', 'Button Color'],
  ['card', 'Card Background'],
  ['text', 'Text Color'],
  ['border', 'Border Color']
];

export function renderThemeSettings(container) {
  const savedBase = { ...DEFAULT_THEME, ...(state.settings?.theme || {}) };
  let draft = { ...savedBase };
  let customColors = parseCustomConfig(draft.customThemeConfig) || getResolvedPaletteColors(draft);
  let customThemes = [];

  const loadCustomThemes = async () => {
    try {
      const res = await api.get('/api/themes');
      customThemes = res.customThemes || [];
    } catch {
      try { customThemes = await api.get('/api/themes/custom'); } catch { customThemes = []; }
    }
    render();
  };

  const applyDraftPreview = () => {
    if (draft.selectedTheme === 'custom') {
      draft.customThemeConfig = JSON.stringify(customColors);
      draft.customAccentHex = customColors.primaryAccent;
      draft.accentPalette = 'custom';
    }
    applyTheme(draft);
    renderHeader();
  };

  const render = () => {
    const colors = getResolvedPaletteColors(draft);
    const btnText = pickAccessibleText(colors.button);
    const ratio = contrastRatio(colors.button, btnText).toFixed(2);
    const contrastOk = Number(ratio) >= 4.5;

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Theme Studio</h1>
            <p>15 coordinated themes, 8 interface styles, and an 8-color custom theme creator. Changes preview live until you click Apply Theme.</p>
          </div>
          <div class="row">
            <button type="button" class="btn btn-secondary" id="ts-reset-btn">${icon('refreshCw')}<span>Reset</span></button>
            <button type="button" class="btn btn-secondary" id="ts-save-custom-btn">${icon('plus')}<span>Save Custom Theme</span></button>
            <button type="button" class="btn btn-primary" id="ts-apply-btn">${icon('save')}<span>Apply Theme</span></button>
          </div>
        </div>

        <div class="theme-studio">
          <div class="stack">
            <!-- Appearance Mode -->
            <div class="card">
              <div class="card-header">
                <div><h2 class="card-title">Appearance Mode</h2><p class="card-subtitle">Dark Mode, Light Mode, or automatic System Default</p></div>
                <span class="badge ${contrastOk ? 'badge-success' : 'badge-warning'}">Contrast ${ratio}:1</span>
              </div>
              <div class="option-grid">
                ${[
                  { id: 'DARK', label: 'Dark Mode', desc: 'Deep coordinated canvas', ic: 'moon' },
                  { id: 'LIGHT', label: 'Light Mode', desc: 'Crisp bright surfaces', ic: 'sun' },
                  { id: 'SYSTEM', label: 'System Default', desc: 'Matches OS setting', ic: 'monitor' }
                ].map((m) => `
                  <button type="button" class="option-card${draft.appearanceMode === m.id ? ' active' : ''}" data-mode="${m.id}">
                    <div class="row" style="gap:7px;">${icon(m.ic)}<strong>${m.label}</strong></div>
                    <span>${m.desc}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- 15 Ready-Made Coordinated Themes -->
            <div class="card">
              <div class="card-header">
                <div><h2 class="card-title">Ready-Made Color Themes (15)</h2><p class="card-subtitle">Each theme coordinates background, sidebar, cards, borders, buttons, text &amp; accents</p></div>
              </div>
              <div class="grid grid-3" style="gap:10px;">
                ${Object.entries(READY_THEMES).map(([id, t]) => {
                  const active = draft.selectedTheme === id;
                  const modePal = draft.appearanceMode === 'LIGHT' ? t.light : t.dark;
                  return `
                    <button type="button" class="option-card${active ? ' active' : ''}" data-theme-pick="${id}" style="text-align:left;gap:8px;padding:12px;">
                      <div class="row-between" style="width:100%;">
                        <strong style="font-size:0.86rem;">${escapeHtml(t.label)}</strong>
                        <span class="row" style="gap:3px;">
                          <span style="width:12px;height:12px;border-radius:50%;background:${modePal.bg};border:1px solid ${modePal.border};"></span>
                          <span style="width:12px;height:12px;border-radius:50%;background:${t.accent};"></span>
                          <span style="width:12px;height:12px;border-radius:50%;background:${t.secondary};"></span>
                        </span>
                      </div>
                      <span style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(t.desc)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 8 Interface Styles -->
            <div class="card">
              <div class="card-header">
                <div><h2 class="card-title">Interface Style</h2><p class="card-subtitle">Pick an overall visual surface treatment — all remain crisp and readable</p></div>
              </div>
              <div class="grid grid-4" style="gap:10px;">
                ${INTERFACE_STYLES.map((st) => `
                  <button type="button" class="option-card${draft.interfaceStyle === st.id ? ' active' : ''}" data-ui-pick="${st.id}" style="padding:11px;">
                    <strong style="font-size:0.84rem;">${escapeHtml(st.label)}</strong>
                    <span style="font-size:0.72rem;">${escapeHtml(st.desc)}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- 8-Color Custom Creator -->
            <div class="card">
              <div class="card-header">
                <div><h2 class="card-title">Custom Color Creator</h2><p class="card-subtitle">Fine-tune every surface with visual pickers or exact HEX values</p></div>
                ${draft.selectedTheme === 'custom' ? '<span class="badge badge-accent">Custom Active</span>' : ''}
              </div>
              <div class="grid grid-2" style="gap:12px;">
                ${COLOR_SLOTS.map(([key, label]) => `
                  <div class="row-between" style="padding:8px 10px;border-radius:8px;border:1px solid var(--border-subtle);background:var(--bg-input);">
                    <label class="form-label" style="margin:0;font-size:0.8rem;" for="cc-hex-${key}">${escapeHtml(label)}</label>
                    <div class="row" style="gap:6px;flex-wrap:nowrap;">
                      <input type="color" class="color-picker-input" data-cc-pick="${key}" value="${escapeHtml(colors[key])}" style="width:34px;height:30px;">
                      <input type="text" class="input font-mono" id="cc-hex-${key}" data-cc-hex="${key}" maxlength="7" value="${escapeHtml(colors[key].toUpperCase())}" style="width:90px;height:30px;font-size:0.76rem;padding:0 6px;">
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Additional Layout Options -->
            <div class="card">
              <div class="grid grid-2" style="gap:14px;">
                <div>
                  <div class="form-label" style="margin-bottom:6px;">Interface Density</div>
                  <div class="option-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">
                    <button type="button" class="option-card${draft.interfaceDensity === 'comfortable' ? ' active' : ''}" data-dens="comfortable"><strong>Comfortable</strong><span>Relaxed spacing</span></button>
                    <button type="button" class="option-card${draft.interfaceDensity === 'compact' ? ' active' : ''}" data-dens="compact"><strong>Compact</strong><span>Higher density</span></button>
                  </div>
                </div>
                <div class="toggle-row" style="border-bottom:0;align-self:end;">
                  <div class="toggle-info"><strong>Reduced Motion</strong><span>Minimize UI animations</span></div>
                  <label class="switch"><input type="checkbox" id="ts-motion" ${draft.reducedMotion ? 'checked' : ''}><span class="switch-slider"></span></label>
                </div>
              </div>
            </div>
          </div>

          <!-- Sticky Live Preview + Saved Custom Themes -->
          <aside class="theme-preview-sticky stack" style="gap:16px;">
            <div class="card">
              <div class="card-header">
                <div><h2 class="card-title">Live Theme Preview</h2><p class="card-subtitle">Sidebar, cards, forms, buttons, charts &amp; progress</p></div>
                <span class="badge badge-accent">Live</span>
              </div>

              <div class="preview-frame" style="background:${colors.background};border:1px solid ${colors.border};border-radius:12px;overflow:hidden;display:grid;grid-template-columns:86px 1fr;min-height:240px;">
                <div style="background:${colors.sidebar};border-right:1px solid ${colors.border};padding:10px 8px;display:flex;flex-direction:column;gap:6px;">
                  <div style="font-size:0.65rem;font-weight:800;color:${colors.text};margin-bottom:4px;letter-spacing:0.1em;">DHANYA</div>
                  <div style="padding:5px 6px;border-radius:6px;background:rgba(var(--accent-rgb),0.18);color:${colors.primaryAccent};font-size:0.65rem;font-weight:700;">Dashboard</div>
                  <div style="padding:5px 6px;border-radius:6px;color:${colors.text};opacity:0.7;font-size:0.65rem;">Tasks</div>
                  <div style="padding:5px 6px;border-radius:6px;color:${colors.text};opacity:0.7;font-size:0.65rem;">Java Studio</div>
                  <div style="padding:5px 6px;border-radius:6px;color:${colors.text};opacity:0.7;font-size:0.65rem;">Memories</div>
                </div>
                <div style="padding:12px;display:flex;flex-direction:column;gap:10px;">
                  <div style="background:${colors.card};border:1px solid ${colors.border};border-radius:8px;padding:10px;">
                    <div class="row-between" style="margin-bottom:4px;">
                      <strong style="font-size:0.75rem;color:${colors.text};">2027 Goal Progress</strong>
                      <span style="font-size:0.68rem;font-weight:700;color:${colors.secondaryAccent};">72%</span>
                    </div>
                    <div style="height:6px;border-radius:99px;background:${colors.border};overflow:hidden;">
                      <div style="width:72%;height:100%;background:linear-gradient(90deg,${colors.primaryAccent},${colors.secondaryAccent});"></div>
                    </div>
                  </div>
                  <div style="display:flex;align-items:flex-end;gap:5px;height:48px;background:${colors.card};border:1px solid ${colors.border};border-radius:8px;padding:8px;">
                    ${[38, 62, 50, 88, 72, 95].map((h, i) => `<div style="flex:1;height:${h}%;border-radius:3px;background:${i % 2 === 0 ? colors.primaryAccent : colors.secondaryAccent};"></div>`).join('')}
                  </div>
                  <input type="text" readonly value="Sample input field..." style="height:28px;border-radius:6px;border:1px solid ${colors.border};background:${colors.card};color:${colors.text};font-size:0.72rem;padding:0 8px;">
                  <div class="row" style="gap:6px;">
                    <span style="flex:1;text-align:center;padding:6px;border-radius:6px;background:${colors.button};color:${btnText};font-size:0.7rem;font-weight:700;">Primary</span>
                    <span style="flex:1;text-align:center;padding:6px;border-radius:6px;border:1px solid ${colors.border};color:${colors.text};font-size:0.7rem;font-weight:600;">Secondary</span>
                  </div>
                </div>
              </div>
              <p class="form-hint" style="margin-top:10px;">Click <strong>Apply Theme</strong> above to save permanently to your account.</p>
            </div>

            <!-- Saved Custom Themes Manager -->
            <div class="card">
              <div class="row-between" style="margin-bottom:10px;">
                <strong style="font-size:0.92rem;">Saved Custom Themes (${customThemes.length})</strong>
              </div>
              ${customThemes.length ? `
                <div class="kv-list">
                  ${customThemes.map((ct) => `
                    <div class="kv-row has-hover-actions" style="padding:8px 10px;gap:6px;">
                      <button type="button" class="row" style="gap:8px;background:none;border:0;color:inherit;cursor:pointer;padding:0;min-width:0;" data-ct-preview="${ct.id}">
                        <span style="width:14px;height:14px;border-radius:50%;background:${escapeHtml(ct.accentColor)};flex-shrink:0;"></span>
                        <span style="font-size:0.84rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(ct.name)}</span>
                        ${ct.isDefault || draft.defaultThemeId === ct.id ? '<span class="badge badge-success" style="font-size:0.65rem;">Default</span>' : ''}
                      </button>
                      <div class="item-actions">
                        <button type="button" class="btn-icon" style="width:26px;height:26px;" data-ct-def="${ct.id}" title="Set as default">${icon('star')}</button>
                        <button type="button" class="btn-icon" style="width:26px;height:26px;" data-ct-ren="${ct.id}" title="Rename">${icon('edit')}</button>
                        <button type="button" class="btn-icon btn-icon-danger" style="width:26px;height:26px;" data-ct-del="${ct.id}" title="Delete">${icon('trash')}</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : '<p class="text-muted" style="font-size:0.8rem;">Use "Save Custom Theme" to save your creations.</p>'}
            </div>
          </aside>
        </div>
      </section>
    `;

    // Bind controls
    container.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
      draft.appearanceMode = b.getAttribute('data-mode');
      if (draft.selectedTheme !== 'custom') customColors = getResolvedPaletteColors(draft);
      applyDraftPreview(); render();
    }));
    container.querySelectorAll('[data-theme-pick]').forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-theme-pick');
      draft.selectedTheme = id;
      draft.customThemeConfig = null;
      const preset = READY_THEMES[id];
      if (preset) {
        draft.customAccentHex = preset.accent;
        draft.accentPalette = 'custom';
      }
      customColors = getResolvedPaletteColors(draft);
      applyDraftPreview(); render();
    }));
    container.querySelectorAll('[data-ui-pick]').forEach((b) => b.addEventListener('click', () => {
      draft.interfaceStyle = b.getAttribute('data-ui-pick');
      applyDraftPreview(); render();
    }));
    container.querySelectorAll('[data-dens]').forEach((b) => b.addEventListener('click', () => {
      draft.interfaceDensity = b.getAttribute('data-dens');
      applyDraftPreview(); render();
    }));
    container.querySelector('#ts-motion')?.addEventListener('change', (e) => {
      draft.reducedMotion = e.target.checked;
      applyDraftPreview();
    });

    container.querySelectorAll('[data-cc-pick]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.getAttribute('data-cc-pick');
        draft.selectedTheme = 'custom';
        customColors = { ...customColors, [k]: inp.value.toUpperCase() };
        const hexInp = container.querySelector(`#cc-hex-${k}`);
        if (hexInp) hexInp.value = inp.value.toUpperCase();
        applyDraftPreview();
      });
      inp.addEventListener('change', () => render());
    });
    container.querySelectorAll('[data-cc-hex]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const k = inp.getAttribute('data-cc-hex');
        const v = inp.value.trim();
        if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
          draft.selectedTheme = 'custom';
          customColors = { ...customColors, [k]: v.toUpperCase() };
          applyDraftPreview();
          render();
        }
      });
    });

    container.querySelector('#ts-reset-btn')?.addEventListener('click', () => {
      draft = { ...DEFAULT_THEME };
      customColors = getResolvedPaletteColors(draft);
      applyDraftPreview();
      render();
      showToast('Previewing original default theme. Click Apply Theme to save.', 'info');
    });

    container.querySelector('#ts-apply-btn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const payload = {
          ...draft,
          accentPalette: 'custom',
          customAccentHex: getResolvedPaletteColors(draft).primaryAccent.toUpperCase(),
          customThemeConfig: draft.selectedTheme === 'custom' ? JSON.stringify(customColors) : null
        };
        const saved = await api.put('/api/settings/theme', payload);
        saveCachedTheme(saved);
        applyTheme(saved);
        setState({ settings: { ...state.settings, theme: saved } });
        draft = { ...saved };
        renderHeader();
        showToast('Theme applied & saved across all modules!', 'success');
      } catch (err) {
        showToast(err.message || 'Could not save theme.', 'error');
      } finally { btn.disabled = false; }
    });

    container.querySelector('#ts-save-custom-btn')?.addEventListener('click', async () => {
      const name = prompt('Enter a name for this custom theme:');
      if (!name || !name.trim()) return;
      const resolvedCols = getResolvedPaletteColors(draft);
      try {
        await api.post('/api/themes/custom', {
          name: name.trim(),
          appearanceMode: draft.appearanceMode,
          accentColor: resolvedCols.primaryAccent.toUpperCase(),
          backgroundStyle: draft.backgroundStyle,
          cardStyle: draft.cardStyle,
          sidebarStyle: draft.sidebarStyle,
          borderStyle: draft.borderStyle,
          interfaceStyle: draft.interfaceStyle,
          configJson: JSON.stringify(resolvedCols)
        });
        showToast(`Saved custom theme "${name.trim()}"!`, 'success');
        await loadCustomThemes();
      } catch (err) { showToast(err.message || 'Could not save custom theme.', 'error'); }
    });

    container.querySelectorAll('[data-ct-preview]').forEach((b) => b.addEventListener('click', () => {
      const ct = customThemes.find((x) => x.id === b.getAttribute('data-ct-preview'));
      if (!ct) return;
      draft.appearanceMode = ct.appearanceMode;
      draft.interfaceStyle = ct.interfaceStyle || 'minimal';
      draft.backgroundStyle = ct.backgroundStyle || 'subtle-mesh';
      draft.cardStyle = ct.cardStyle || 'elevated';
      draft.sidebarStyle = ct.sidebarStyle || 'default';
      draft.borderStyle = ct.borderStyle || 'subtle';
      const parsed = parseCustomConfig(ct.configJson);
      if (parsed) {
        draft.selectedTheme = 'custom';
        customColors = parsed;
      } else {
        draft.selectedTheme = 'custom';
        customColors = { ...getResolvedPaletteColors(draft), primaryAccent: ct.accentColor, button: ct.accentColor };
      }
      applyDraftPreview(); render();
      showToast(`Previewing "${ct.name}". Click Apply Theme to persist.`, 'info');
    }));

    container.querySelectorAll('[data-ct-def]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-ct-def');
      try {
        await api.post(`/api/themes/${id}/default`, {});
        draft.defaultThemeId = id;
        showToast('Default theme updated!', 'success');
        await loadCustomThemes();
      } catch (err) { showToast(err.message || 'Could not set default.', 'error'); }
    }));

    container.querySelectorAll('[data-ct-ren]').forEach((b) => b.addEventListener('click', async () => {
      const ct = customThemes.find((x) => x.id === b.getAttribute('data-ct-ren'));
      if (!ct) return;
      const next = prompt('Rename custom theme:', ct.name);
      if (!next || !next.trim()) return;
      try {
        await api.put(`/api/themes/${ct.id}`, {
          name: next.trim(),
          appearanceMode: ct.appearanceMode,
          accentColor: ct.accentColor,
          backgroundStyle: ct.backgroundStyle,
          cardStyle: ct.cardStyle,
          sidebarStyle: ct.sidebarStyle,
          borderStyle: ct.borderStyle,
          interfaceStyle: ct.interfaceStyle || 'minimal',
          configJson: ct.configJson
        });
        showToast('Theme renamed!', 'success');
        await loadCustomThemes();
      } catch (err) { showToast(err.message || 'Rename failed.', 'error'); }
    }));

    container.querySelectorAll('[data-ct-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Custom Theme', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/themes/${b.getAttribute('data-ct-del')}`);
        showToast('Custom theme deleted.', 'success');
        await loadCustomThemes();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  loadCustomThemes();
}
