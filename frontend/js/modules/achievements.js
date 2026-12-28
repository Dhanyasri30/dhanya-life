import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatDateTime } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

const ACH_ICONS = ['trophy', 'star', 'flame', 'target', 'sparkles', 'checkCircle', 'heart', 'camera', 'coffee', 'code'];

export async function renderAchievements(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const tf = state.settings?.general?.timeFormat || '12H';
  const today = getTodayIso(tz);
  let list = [];
  let custom = [];

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Achievements...</p></div></div>`;

  const load = async () => {
    try {
      const [sys, cus] = await Promise.all([
        api.get(`/api/achievements?today=${today}`),
        api.get('/api/achievements/custom')
      ]);
      list = sys || [];
      custom = cus || [];
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load achievements.')}</span></div>`;
    }
  };

  const openCustomModal = (existing = null) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="ca-bg"><div class="modal-dialog">
        <div class="modal-header"><h3>${existing ? 'Edit Custom Achievement' : 'Create Custom Achievement'}</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="ca-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Title *</label><input class="input" id="ca-title" required maxlength="140" placeholder="e.g., Built My First Spring Boot API" value="${escapeHtml(existing?.title || '')}"></div>
          <div class="form-group"><label class="form-label">Description</label><textarea class="textarea" id="ca-desc" maxlength="400" rows="2">${escapeHtml(existing?.description || '')}</textarea></div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Category</label><input class="input" id="ca-cat" maxlength="40" value="${escapeHtml(existing?.category || 'Personal')}"></div>
            <div class="form-group"><label class="form-label">Icon</label><select class="select" id="ca-icon">${ACH_ICONS.map((ic) => `<option value="${ic}"${(existing?.iconName || 'trophy') === ic ? ' selected' : ''}>${ic}</option>`).join('')}</select></div>
          </div>
          <label class="row" style="gap:8px;cursor:pointer;font-size:0.88rem;">
            <input type="checkbox" id="ca-unlocked"${existing?.unlocked ? ' checked' : ''}>
            <span>Mark as Unlocked</span>
          </label>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Create'}</button>
          </div>
        </form>
      </div></div>
    `;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#ca-bg')?.addEventListener('click', (e) => { if (e.target.id === 'ca-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    root.querySelector('#ca-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        title: root.querySelector('#ca-title').value.trim(),
        description: root.querySelector('#ca-desc').value.trim(),
        category: root.querySelector('#ca-cat').value.trim() || 'Personal',
        iconName: root.querySelector('#ca-icon').value,
        unlocked: root.querySelector('#ca-unlocked').checked
      };
      try {
        if (existing) await api.put(`/api/achievements/custom/${existing.id}`, payload);
        else await api.post('/api/achievements/custom', payload);
        showToast(existing ? 'Custom achievement updated!' : 'Custom achievement created!', 'success');
        close();
        await load();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
  };

  const render = () => {
    const unlockedCount = list.filter((a) => a.unlocked).length;
    const customUnlocked = custom.filter((a) => a.unlocked).length;

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Achievements</h1>
            <p>${unlockedCount} / ${list.length} system milestones unlocked · ${customUnlocked} / ${custom.length} custom achievements unlocked.</p>
          </div>
          <button type="button" class="btn btn-primary" id="ca-add-btn">${icon('plus')}<span>Custom Achievement</span></button>
        </div>

        <div class="card" style="margin-bottom:20px;">
          <div class="card-header">
            <div><h2 class="card-title">Custom Achievements (${custom.length})</h2><p class="card-subtitle">Define your own personal milestones — edit, unlock, or delete anytime.</p></div>
          </div>
          ${custom.length ? `
            <div class="grid grid-3">
              ${custom.map((a) => `
                <article class="card has-hover-actions" style="${a.unlocked ? 'border-color:rgba(16,185,129,0.5);' : ''}display:flex;flex-direction:column;gap:10px;padding:16px;">
                  <div class="row-between">
                    <div class="stat-icon" style="${a.unlocked ? 'background:rgba(16,185,129,0.16);color:var(--status-success);' : 'background:var(--bg-surface-hover);color:var(--text-muted);'}">${icon(a.iconName || 'trophy')}</div>
                    <div class="item-actions">
                      <button type="button" class="btn-icon" data-ca-toggle="${a.id}" title="${a.unlocked ? 'Mark locked' : 'Mark unlocked'}">${icon(a.unlocked ? 'checkCircle' : 'star')}</button>
                      <button type="button" class="btn-icon" data-ca-edit="${a.id}" title="Edit">${icon('edit')}</button>
                      <button type="button" class="btn-icon btn-icon-danger" data-ca-del="${a.id}" title="Delete">${icon('trash')}</button>
                    </div>
                  </div>
                  <div>
                    <strong>${escapeHtml(a.title)}</strong>
                    ${a.description ? `<p class="text-secondary" style="font-size:0.82rem;margin-top:3px;">${escapeHtml(a.description)}</p>` : ''}
                  </div>
                  <div class="row-between text-muted" style="font-size:0.75rem;margin-top:auto;">
                    <span class="badge ${a.unlocked ? 'badge-success' : 'badge-neutral'}">${a.unlocked ? 'Unlocked' : 'In Progress'}</span>
                    <span>${escapeHtml(a.category || 'Personal')}</span>
                  </div>
                </article>
              `).join('')}
            </div>
          ` : `<div class="empty-state">${icon('trophy')}<strong>No custom achievements yet</strong><p>Click "Custom Achievement" to celebrate personal milestones beyond system presets.</p></div>`}
        </div>

        <h2 style="font-size:1.05rem;margin-bottom:12px;">System Milestones (${unlockedCount}/${list.length})</h2>
        <div class="grid grid-3">
          ${list.map((a) => {
            const pct = Math.min(100, Math.round((a.current / Math.max(1, a.target)) * 100));
            return `
              <article class="card" style="${a.unlocked ? 'border-color:rgba(16,185,129,0.5);' : 'opacity:0.86;'}display:flex;flex-direction:column;gap:10px;">
                <div class="row-between">
                  <div class="stat-icon" style="${a.unlocked ? 'background:rgba(16,185,129,0.16);color:var(--status-success);' : 'background:var(--bg-surface-hover);color:var(--text-muted);'}">${icon(a.icon)}</div>
                  <span class="badge ${a.unlocked ? 'badge-success' : 'badge-neutral'}">${a.unlocked ? 'Unlocked' : 'Locked'}</span>
                </div>
                <div>
                  <strong style="font-size:0.98rem;">${escapeHtml(a.title)}</strong>
                  <p class="text-secondary" style="font-size:0.82rem;margin-top:3px;">${escapeHtml(a.description)}</p>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%;${a.unlocked ? 'background:var(--status-success);' : ''}"></div></div>
                <div class="row-between text-muted" style="font-size:0.75rem;">
                  <span>${escapeHtml(a.condition)} (${a.current}/${a.target})</span>
                  <span>${a.unlocked && a.unlockedAt ? escapeHtml(formatDateTime(a.unlockedAt, tz, tf)) : `${pct}%`}</span>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;

    container.querySelector('#ca-add-btn')?.addEventListener('click', () => openCustomModal(null));
    container.querySelectorAll('[data-ca-edit]').forEach((b) => b.addEventListener('click', () => {
      const a = custom.find((x) => x.id === b.getAttribute('data-ca-edit'));
      if (a) openCustomModal(a);
    }));
    container.querySelectorAll('[data-ca-toggle]').forEach((b) => b.addEventListener('click', async () => {
      const a = custom.find((x) => x.id === b.getAttribute('data-ca-toggle'));
      if (!a) return;
      try {
        await api.put(`/api/achievements/custom/${a.id}`, {
          title: a.title, description: a.description, iconName: a.iconName, category: a.category, unlocked: !a.unlocked
        });
        await load();
      } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
    }));
    container.querySelectorAll('[data-ca-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Custom Achievement', message: 'Are you sure you want to delete this item?', detail: 'System milestones and earned history remain untouched.' }))) return;
      try {
        await api.delete(`/api/achievements/custom/${b.getAttribute('data-ca-del')}`);
        showToast('Custom achievement deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  await load();
}
