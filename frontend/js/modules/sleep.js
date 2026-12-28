import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

export async function renderSleep(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  const targetHrs = Number(state.settings?.targets?.sleepTargetHours ?? 7.75);
  let logs = [];

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Sleep Tracker...</p></div></div>`;

  const load = async () => {
    try {
      logs = await api.get('/api/health/sleep');
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load sleep logs.')}</span></div>`;
    }
  };

  const render = () => {
    const avg = logs.length ? (logs.reduce((a, s) => a + Number(s.durationHours), 0) / logs.length).toFixed(2) : '0.00';
    const recent = [...logs].slice(0, 7).reverse();
    const maxH = Math.max(targetHrs, ...recent.map((r) => Number(r.durationHours)), 10);

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Sleep Tracker</h1>
            <p>Duration is calculated automatically from bedtime to wake-up time. Target: ${targetHrs} hrs/night.</p>
          </div>
        </div>

        <div class="grid grid-3" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Latest Sleep</div><div class="stat-value">${logs.length ? `${logs[0].durationHours} hrs` : '—'}</div><div class="stat-foot">${logs[0]?.sleepDate || 'No logs yet'}</div></article>
          <article class="stat-card"><div class="stat-label">Average Duration</div><div class="stat-value">${avg} hrs</div><div class="stat-foot">${logs.length} night(s) logged</div></article>
          <article class="stat-card"><div class="stat-label">Target</div><div class="stat-value">${targetHrs} hrs</div><div class="stat-foot">Routine: 10:30 PM – 6:15 AM</div></article>
        </div>

        <div class="grid grid-2" style="align-items:start;margin-bottom:18px;">
          <div class="card">
            <h2 class="card-title" style="margin-bottom:14px;">Log Sleep</h2>
            <form id="sl-form" class="form-grid">
              <div class="form-group"><label class="form-label">Wake-up Date</label><input class="input" id="sl-date" type="date" required value="${today}"></div>
              <div class="form-group"><label class="form-label">Quality</label><select class="select" id="sl-qual"><option value="EXCELLENT">EXCELLENT</option><option value="GOOD" selected>GOOD</option><option value="FAIR">FAIR</option><option value="POOR">POOR</option></select></div>
              <div class="form-group"><label class="form-label">Bedtime</label><input class="input" id="sl-bed" type="time" required value="22:30"></div>
              <div class="form-group"><label class="form-label">Wake-up Time</label><input class="input" id="sl-wake" type="time" required value="06:15"></div>
              <div class="form-group full"><label class="form-label">Notes</label><input class="input" id="sl-notes" maxlength="500" placeholder="Restful, interrupted, screen time..."></div>
              <div class="form-group full" style="align-items:flex-end;"><button type="submit" class="btn btn-primary">${icon('plus')}<span>Save Sleep Log</span></button></div>
            </form>
          </div>
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Recent Sleep Trend (Last 7 Logs)</h2>
            ${recent.length ? `
              <div class="preview-bars" style="height:140px;align-items:flex-end;">
                ${recent.map((r) => {
                  const h = Math.max(6, Math.round((Number(r.durationHours) / maxH) * 100));
                  const ok = Number(r.durationHours) >= targetHrs;
                  return `<div class="preview-bar" title="${r.sleepDate}: ${r.durationHours}h (${r.quality})" style="height:${h}%;background:${ok ? 'var(--status-success)' : 'var(--accent)'};"></div>`;
                }).join('')}
              </div>
              <div class="row-between text-muted" style="font-size:0.72rem;margin-top:6px;">
                <span>${recent[0].sleepDate}</span><span>Green = met ${targetHrs}h target</span><span>${recent[recent.length - 1].sleepDate}</span>
              </div>
            ` : '<p class="text-muted" style="font-size:0.86rem;">Log your sleep to view duration trends.</p>'}
          </div>
        </div>

        <div class="card">
          <h2 class="card-title" style="margin-bottom:12px;">Sleep History</h2>
          ${logs.length ? `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>Date</th><th>Bedtime</th><th>Wake-up</th><th>Duration</th><th>Quality</th><th>Notes</th><th></th></tr></thead>
              <tbody>${logs.map((s) => `
                <tr>
                  <td class="font-mono">${s.sleepDate}</td><td class="font-mono">${s.bedtime}</td><td class="font-mono">${s.wakeTime}</td>
                  <td><strong>${s.durationHours} hrs</strong></td>
                  <td><span class="badge ${s.quality === 'POOR' ? 'badge-danger' : (s.quality === 'FAIR' ? 'badge-warning' : 'badge-success')}">${s.quality}</span></td>
                  <td style="white-space:normal;max-width:220px;">${escapeHtml(s.notes || '—')}</td>
                  <td>
                    <div class="item-actions">
                      <button type="button" class="btn-icon" data-edit-sl="${s.id}" title="Edit sleep log">${icon('edit')}</button>
                      <button type="button" class="btn-icon btn-icon-danger" data-del-sl="${s.id}" title="Delete sleep log">${icon('trash')}</button>
                    </div>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table></div>
          ` : `<div class="empty-state">${icon('moon')}<strong>No sleep records yet</strong></div>`}
        </div>
      </section>
    `;

    container.querySelector('#sl-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/api/health/sleep', {
          sleepDate: container.querySelector('#sl-date').value,
          bedtime: container.querySelector('#sl-bed').value,
          wakeTime: container.querySelector('#sl-wake').value,
          quality: container.querySelector('#sl-qual').value,
          notes: container.querySelector('#sl-notes').value.trim()
        });
        showToast('Sleep log saved!', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
    container.querySelectorAll('[data-edit-sl]').forEach((b) => b.addEventListener('click', () => {
      const s = logs.find((x) => x.id === b.getAttribute('data-edit-sl'));
      if (!s) return;
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop" id="sle-bg"><div class="modal-dialog">
        <div class="modal-header"><h3>Edit Sleep Log</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="sle-form" class="form-grid">
          <div class="form-group"><label class="form-label">Wake-up Date</label><input class="input" id="sle-date" type="date" required value="${s.sleepDate}"></div>
          <div class="form-group"><label class="form-label">Quality</label><select class="select" id="sle-qual">${['EXCELLENT','GOOD','FAIR','POOR'].map((q) => `<option value="${q}"${s.quality === q ? ' selected' : ''}>${q}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Bedtime</label><input class="input" id="sle-bed" type="time" required value="${s.bedtime}"></div>
          <div class="form-group"><label class="form-label">Wake-up Time</label><input class="input" id="sle-wake" type="time" required value="${s.wakeTime}"></div>
          <div class="form-group full"><label class="form-label">Notes</label><input class="input" id="sle-notes" maxlength="500" value="${escapeHtml(s.notes || '')}"></div>
          <div class="modal-footer full"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form>
      </div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#sle-bg')?.addEventListener('click', (e) => { if (e.target.id === 'sle-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
      root.querySelector('#sle-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.put(`/api/health/sleep/${s.id}`, {
            sleepDate: root.querySelector('#sle-date').value,
            bedtime: root.querySelector('#sle-bed').value,
            wakeTime: root.querySelector('#sle-wake').value,
            quality: root.querySelector('#sle-qual').value,
            notes: root.querySelector('#sle-notes').value.trim()
          });
          showToast('Sleep log updated!', 'success'); close(); await load();
        } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
      });
    }));
    container.querySelectorAll('[data-del-sl]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Sleep Log', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/health/sleep/${b.getAttribute('data-del-sl')}`);
        showToast('Sleep log moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  await load();
}
