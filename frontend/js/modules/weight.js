import { api } from '../api.js';
import { state } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

export async function renderWeight(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  let data = null;

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Weight Tracker...</p></div></div>`;

  const load = async () => {
    try {
      data = await api.get('/api/health/weight');
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load weight logs.')}</span></div>`;
    }
  };

  const buildSvgChart = (history) => {
    if (history.length < 2) return '<p class="text-muted" style="font-size:0.86rem;">Add at least 2 entries to view your weight progress chart.</p>';
    const vals = history.map((h) => Number(h.weightKg));
    const min = Math.min(...vals) - 1;
    const max = Math.max(...vals) + 1;
    const w = 520, h = 150, pad = 20;
    const pts = vals.map((v, i) => {
      const x = pad + (i / (vals.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / Math.max(0.1, max - min)) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:150px;display:block;">
        <polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
        ${vals.map((v, i) => {
          const x = pad + (i / (vals.length - 1)) * (w - pad * 2);
          const y = h - pad - ((v - min) / Math.max(0.1, max - min)) * (h - pad * 2);
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="var(--accent)"><title>${history[i].logDate}: ${v} kg</title></circle>`;
        }).join('')}
      </svg>
    `;
  };

  const render = () => {
    const rev = [...data.history].reverse();
    const deltaStr = data.deltaKg === null ? '—' : `${Number(data.deltaKg) > 0 ? '+' : ''}${data.deltaKg} kg`;

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div><h1>Weight Tracker</h1><p>Track body weight history against your target weight configured in Settings.</p></div>
          <button type="button" class="btn btn-secondary btn-sm" data-go="settings">${icon('settings')}<span>Edit Target Weight</span></button>
        </div>

        <div class="grid grid-4" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Current Weight</div><div class="stat-value">${data.currentWeightKg !== null ? `${data.currentWeightKg} kg` : '—'}</div></article>
          <article class="stat-card"><div class="stat-label">Previous Weight</div><div class="stat-value">${data.previousWeightKg !== null ? `${data.previousWeightKg} kg` : '—'}</div></article>
          <article class="stat-card"><div class="stat-label">Change</div><div class="stat-value">${deltaStr}</div></article>
          <article class="stat-card"><div class="stat-label">Target Weight</div><div class="stat-value">${data.targetWeightKg !== null ? `${data.targetWeightKg} kg` : 'Unset'}</div></article>
        </div>

        <div class="grid grid-2" style="align-items:start;margin-bottom:18px;">
          <div class="card">
            <h2 class="card-title" style="margin-bottom:14px;">Log Weight</h2>
            <form id="wt-form" class="stack" style="gap:12px;">
              <div class="form-grid">
                <div class="form-group"><label class="form-label">Date</label><input class="input" id="wt-date" type="date" required value="${today}"></div>
                <div class="form-group"><label class="form-label">Weight (kg)</label><input class="input" id="wt-kg" type="number" step="0.1" min="20" max="350" required placeholder="e.g., 68.5"></div>
              </div>
              <div class="form-group"><label class="form-label">Notes</label><input class="input" id="wt-notes" maxlength="300" placeholder="Morning weigh-in..."></div>
              <div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">${icon('plus')}<span>Save Entry</span></button></div>
            </form>
          </div>
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Progress Chart</h2>
            ${buildSvgChart(data.history)}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title" style="margin-bottom:12px;">Weight History (${rev.length})</h2>
          ${rev.length ? `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>Date</th><th>Weight</th><th>Notes</th><th></th></tr></thead>
              <tbody>${rev.map((w) => `
                <tr>
                  <td class="font-mono">${w.logDate}</td><td><strong>${w.weightKg} kg</strong></td>
                  <td style="white-space:normal;">${escapeHtml(w.notes || '—')}</td>
                  <td>
                    <div class="item-actions">
                      <button type="button" class="btn-icon" data-edit-wt="${w.id}" title="Edit weight log">${icon('edit')}</button>
                      <button type="button" class="btn-icon btn-icon-danger" data-del-wt="${w.id}" title="Delete weight log">${icon('trash')}</button>
                    </div>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table></div>
          ` : `<div class="empty-state">${icon('scale')}<strong>No weight logs recorded yet</strong></div>`}
        </div>
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => navigate(b.getAttribute('data-go'))));
    container.querySelector('#wt-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/api/health/weight', {
          logDate: container.querySelector('#wt-date').value,
          weightKg: Number(container.querySelector('#wt-kg').value),
          notes: container.querySelector('#wt-notes').value.trim()
        });
        showToast('Weight logged!', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
    container.querySelectorAll('[data-edit-wt]').forEach((b) => b.addEventListener('click', () => {
      const w = data.history.find((x) => x.id === b.getAttribute('data-edit-wt'));
      if (!w) return;
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop" id="wte-bg"><div class="modal-dialog">
        <div class="modal-header"><h3>Edit Weight Log</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="wte-form" class="stack" style="gap:12px;">
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Date</label><input class="input" id="wte-date" type="date" required value="${w.logDate}"></div>
            <div class="form-group"><label class="form-label">Weight (kg)</label><input class="input" id="wte-kg" type="number" step="0.1" min="20" max="350" required value="${w.weightKg}"></div>
          </div>
          <div class="form-group"><label class="form-label">Notes</label><input class="input" id="wte-notes" maxlength="300" value="${escapeHtml(w.notes || '')}"></div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form>
      </div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#wte-bg')?.addEventListener('click', (e) => { if (e.target.id === 'wte-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
      root.querySelector('#wte-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.put(`/api/health/weight/${w.id}`, {
            logDate: root.querySelector('#wte-date').value,
            weightKg: Number(root.querySelector('#wte-kg').value),
            notes: root.querySelector('#wte-notes').value.trim()
          });
          showToast('Weight entry updated!', 'success'); close(); await load();
        } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
      });
    }));
    container.querySelectorAll('[data-del-wt]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Weight Log', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/health/weight/${b.getAttribute('data-del-wt')}`);
        showToast('Weight log moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  await load();
}
