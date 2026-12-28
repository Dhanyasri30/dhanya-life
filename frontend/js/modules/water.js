import { api } from '../api.js';
import { state } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso, shiftIsoDate } from '../utils/date-helpers.js';

export async function renderWater(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  let selectedDate = today;
  let trendDays = 7;
  let data = null;

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Water Tracker...</p></div></div>`;

  const load = async () => {
    try {
      data = await api.get(`/api/health/water?date=${selectedDate}&days=${trendDays}`);
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load water tracker.')}</span></div>`;
    }
  };

  const quickAdd = async (amountMl) => {
    try {
      const nowTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date());
      await api.post('/api/health/water', { logDate: selectedDate, amountMl, loggedTime: nowTime, notes: '' });
      showToast(`Added +${amountMl} ml`, 'success', 2000);
      await load();
    } catch (err) { showToast(err.message || 'Could not log water.', 'error'); }
  };

  const openEditModal = (log) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="w-bg"><div class="modal-dialog">
        <div class="modal-header"><h3>Edit Water Log</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="w-edit-form" class="stack" style="gap:12px;">
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Amount (ml)</label><input class="input" id="we-amt" type="number" min="1" max="10000" required value="${log.amountMl}"></div>
            <div class="form-group"><label class="form-label">Time</label><input class="input" id="we-time" type="time" value="${escapeHtml(log.loggedTime || '')}"></div>
          </div>
          <div class="form-group"><label class="form-label">Notes</label><input class="input" id="we-notes" maxlength="250" value="${escapeHtml(log.notes || '')}"></div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form>
      </div></div>
    `;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#w-bg')?.addEventListener('click', (e) => { if (e.target.id === 'w-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    root.querySelector('#w-edit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.put(`/api/health/water/${log.id}`, {
          logDate: log.logDate,
          amountMl: Number(root.querySelector('#we-amt').value),
          loggedTime: root.querySelector('#we-time').value || '',
          notes: root.querySelector('#we-notes').value.trim()
        });
        showToast('Log updated!', 'success');
        close();
        await load();
      } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
    });
  };

  const render = () => {
    const pct = Math.min(100, Math.round((data.totalMl / Math.max(1, data.targetMl)) * 100));
    const maxTrend = Math.max(data.targetMl, ...data.trend.map((p) => p.totalMl), 1000);

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Water Tracker</h1>
            <p>Daily hydration target: ${data.targetMl.toLocaleString()} ml (configurable in Settings). Personal tracking only.</p>
          </div>
          <div class="row">
            <div class="date-nav">
              <button type="button" class="btn-icon" id="w-prev" style="width:30px;height:30px;">${icon('chevronLeft')}</button>
              <input type="date" id="w-date" value="${selectedDate}">
              <button type="button" class="btn-icon" id="w-next" style="width:30px;height:30px;">${icon('chevronRight')}</button>
              ${selectedDate !== today ? '<button type="button" class="btn btn-ghost btn-sm" id="w-today">Today</button>' : ''}
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-go="settings">${icon('settings')}<span>Target</span></button>
          </div>
        </div>

        <div class="grid grid-4" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Intake Today</div><div class="stat-value" style="color:var(--accent);">${data.totalMl.toLocaleString()} ml</div><div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div></article>
          <article class="stat-card"><div class="stat-label">Daily Target</div><div class="stat-value">${data.targetMl.toLocaleString()} ml</div><div class="stat-foot">${pct}% achieved</div></article>
          <article class="stat-card"><div class="stat-label">Remaining</div><div class="stat-value">${data.remainingMl.toLocaleString()} ml</div><div class="stat-foot">${data.remainingMl === 0 ? 'Target reached!' : 'Keep hydrating'}</div></article>
          <article class="stat-card"><div class="stat-label">Logs Recorded</div><div class="stat-value">${data.logs.length}</div><div class="stat-foot">${selectedDate}</div></article>
        </div>

        <div class="grid grid-2" style="align-items:start;margin-bottom:18px;">
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">Quick Add</h2><p class="card-subtitle">Tap a preset or enter a custom quantity</p></div></div>
            <div class="row" style="margin-bottom:14px;">
              ${[250, 500, 750, 1000].map((ml) => `<button type="button" class="btn btn-primary btn-sm" data-qadd="${ml}">+${ml} ml</button>`).join('')}
            </div>
            <form id="w-custom-form" class="row">
              <input class="input" id="w-custom-amt" type="number" min="1" max="10000" placeholder="Custom ml (e.g., 350)" required style="flex:1;">
              <input class="input" id="w-custom-note" maxlength="250" placeholder="Note (optional)" style="flex:1;">
              <button type="submit" class="btn btn-secondary btn-sm">${icon('plus')}<span>Add</span></button>
            </form>
          </div>

          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">Hydration Trend</h2><p class="card-subtitle">Actual daily ml recorded</p></div>
              <div class="tabs">
                <button type="button" class="tab-btn${trendDays === 7 ? ' active' : ''}" data-tdays="7">7D</button>
                <button type="button" class="tab-btn${trendDays === 30 ? ' active' : ''}" data-tdays="30">30D</button>
              </div>
            </div>
            <div class="preview-bars" style="height:120px;align-items:flex-end;gap:4px;">
              ${data.trend.map((pt) => {
                const h = Math.max(3, Math.round((pt.totalMl / maxTrend) * 100));
                const hit = pt.totalMl >= data.targetMl;
                return `<div class="preview-bar" title="${pt.date}: ${pt.totalMl} ml" style="height:${pt.totalMl === 0 ? 2 : h}%;background:${hit ? 'var(--status-success)' : 'var(--accent)'};opacity:${pt.totalMl === 0 ? 0.2 : 0.92};"></div>`;
              }).join('')}
            </div>
            <div class="row-between text-muted" style="font-size:0.72rem;margin-top:6px;">
              <span>${data.trend[0]?.date || ''}</span>
              <span>Target line: ${data.targetMl.toLocaleString()} ml (green = met)</span>
              <span>${data.trend[data.trend.length - 1]?.date || ''}</span>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div><h2 class="card-title">Logs for ${escapeHtml(selectedDate)}</h2></div></div>
          ${data.logs.length ? `
            <div class="kv-list">
              ${data.logs.map((l) => `
                <div class="kv-row">
                  <div class="row" style="gap:10px;">
                    <span class="badge badge-accent font-mono">${l.amountMl} ml</span>
                    <span class="font-mono text-muted" style="font-size:0.8rem;">${escapeHtml(l.loggedTime || '--:--')}</span>
                    <span class="text-secondary">${escapeHtml(l.notes || '')}</span>
                  </div>
                  <div class="item-actions">
                    <button type="button" class="btn-icon" data-edit-w="${l.id}" title="Edit">${icon('edit')}</button>
                    <button type="button" class="btn-icon btn-icon-danger" data-del-w="${l.id}" title="Delete">${icon('trash')}</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `<div class="empty-state">${icon('droplet')}<strong>No water logs yet for this date</strong><p>Use the quick-add buttons above to log your hydration.</p></div>`}
        </div>
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => navigate(b.getAttribute('data-go'))));
    container.querySelector('#w-prev')?.addEventListener('click', () => { selectedDate = shiftIsoDate(selectedDate, -1); load(); });
    container.querySelector('#w-next')?.addEventListener('click', () => { selectedDate = shiftIsoDate(selectedDate, 1); load(); });
    container.querySelector('#w-today')?.addEventListener('click', () => { selectedDate = today; load(); });
    container.querySelector('#w-date')?.addEventListener('change', (e) => { if (e.target.value) { selectedDate = e.target.value; load(); } });
    container.querySelectorAll('[data-qadd]').forEach((b) => b.addEventListener('click', () => quickAdd(Number(b.getAttribute('data-qadd')))));
    container.querySelectorAll('[data-tdays]').forEach((b) => b.addEventListener('click', () => { trendDays = Number(b.getAttribute('data-tdays')); load(); }));

    container.querySelector('#w-custom-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const amountMl = Number(container.querySelector('#w-custom-amt').value);
      const notes = container.querySelector('#w-custom-note').value.trim();
      const nowTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date());
      try {
        await api.post('/api/health/water', { logDate: selectedDate, amountMl, loggedTime: nowTime, notes });
        showToast(`Added +${amountMl} ml`, 'success');
        await load();
      } catch (err) { showToast(err.message || 'Failed to log water.', 'error'); }
    });

    container.querySelectorAll('[data-edit-w]').forEach((b) => b.addEventListener('click', () => {
      const log = data.logs.find((x) => x.id === b.getAttribute('data-edit-w'));
      if (log) openEditModal(log);
    }));
    container.querySelectorAll('[data-del-w]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Water Log', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/health/water/${b.getAttribute('data-del-w')}`);
        showToast('Log moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  await load();
}
