import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso, shiftIsoDate } from '../utils/date-helpers.js';
import { navigate } from '../router.js';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export async function renderCalendar(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  let cursorDate = today;
  let view = 'month'; // month | week | day
  let items = [];
  let filters = { CUSTOM: true, TASK: true, GOAL: true, MEMORY: true };

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Calendar...</p></div></div>`;

  const getRange = () => {
    const [y, m, d] = cursorDate.split('-').map(Number);
    if (view === 'day') return { start: cursorDate, end: cursorDate };
    if (view === 'week') {
      const dt = new Date(Date.UTC(y, m - 1, d));
      const start = shiftIsoDate(cursorDate, -dt.getUTCDay());
      return { start, end: shiftIsoDate(start, 6) };
    }
    const first = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { start: first, end: `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}` };
  };

  const load = async () => {
    const { start, end } = getRange();
    try {
      items = await api.get(`/api/calendar?start=${start}&end=${end}`);
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load calendar.')}</span></div>`;
    }
  };

  const openEventModal = (defaultDate, existing = null) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="cal-bg"><div class="modal-dialog">
        <div class="modal-header"><h3>${existing ? 'Edit Event' : 'Add Calendar Event'}</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="ev-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Title</label><input class="input" id="ev-title" required maxlength="160" value="${escapeHtml(existing?.title || '')}"></div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Date</label><input class="input" id="ev-date" type="date" required value="${escapeHtml(existing?.date || defaultDate)}"></div>
            <div class="form-group"><label class="form-label">Type</label><select class="select" id="ev-type"><option value="EVENT"${(existing?.itemType || 'EVENT') === 'EVENT' ? ' selected' : ''}>Event</option><option value="MILESTONE"${existing?.itemType === 'MILESTONE' ? ' selected' : ''}>Milestone</option><option value="LEARNING_SESSION"${existing?.itemType === 'LEARNING_SESSION' ? ' selected' : ''}>Learning Session</option></select></div>
            <div class="form-group"><label class="form-label">Start Time</label><input class="input" id="ev-start" type="time" value="${escapeHtml(existing?.startTime || '')}"></div>
            <div class="form-group"><label class="form-label">End Time</label><input class="input" id="ev-end" type="time" value="${escapeHtml(existing?.endTime || '')}"></div>
          </div>
          <div class="form-group"><label class="form-label">Color</label><input type="color" id="ev-col" class="color-picker-input" value="${escapeHtml(existing?.colorHex || '#3B82F6')}"></div>
          <div class="form-group"><label class="form-label">Description</label><textarea class="textarea" id="ev-desc" maxlength="600">${escapeHtml(existing?.description || '')}</textarea></div>
          <div class="modal-footer">
            ${existing ? `<button type="button" class="btn btn-danger" id="ev-del">${icon('trash')}<span>Delete</span></button>` : ''}
            <button type="button" class="btn btn-secondary" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? 'Save' : 'Add Event'}</button>
          </div>
        </form>
      </div></div>
    `;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#cal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'cal-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    root.querySelector('#ev-del')?.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Event', message: 'Are you sure you want to delete this item?' }))) return;
      await api.delete(`/api/calendar/events/${existing.id}`);
      showToast('Event moved to Recently Deleted.', 'success');
      close();
      await load();
    });
    root.querySelector('#ev-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        title: root.querySelector('#ev-title').value.trim(),
        eventDate: root.querySelector('#ev-date').value,
        eventType: root.querySelector('#ev-type').value,
        startTime: root.querySelector('#ev-start').value || '',
        endTime: root.querySelector('#ev-end').value || '',
        colorHex: root.querySelector('#ev-col').value,
        description: root.querySelector('#ev-desc').value.trim()
      };
      try {
        if (existing) await api.put(`/api/calendar/events/${existing.id}`, payload);
        else await api.post('/api/calendar/events', payload);
        showToast('Event saved!', 'success');
        close();
        await load();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
  };

  const openDayMemoriesOrAddModal = (isoDate) => {
    const dayMemories = items.filter((it) => it.date === isoDate && it.source === 'MEMORY');
    if (!dayMemories.length) { openEventModal(isoDate); return; }
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="day-mem-bg"><div class="modal-dialog">
        <div class="modal-header">
          <h3>${escapeHtml(isoDate)} — Memories & Actions</h3>
          <button type="button" class="btn-icon" data-close>${icon('x')}</button>
        </div>
        <div class="stack" style="gap:10px;">
          <div class="text-muted" style="font-size:0.78rem;font-weight:700;text-transform:uppercase;">Memories Recorded (${dayMemories.length})</div>
          ${dayMemories.map((m) => `
            <div style="padding:10px 12px;border-radius:8px;border:1px solid var(--border-subtle);border-left:4px solid #EC4899;background:var(--bg-input);">
              <strong style="display:block;">${escapeHtml(m.title)}</strong>
              <span class="badge badge-neutral" style="margin-top:4px;">${escapeHtml(m.itemType)}</span>
              ${m.description ? `<p class="text-secondary" style="font-size:0.82rem;margin-top:6px;">${escapeHtml(m.description)}</p>` : ''}
            </div>
          `).join('')}
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="dm-add-ev">${icon('plus')}<span>Add Event</span></button>
            <button type="button" class="btn btn-primary" id="dm-open-mem">${icon('camera')}<span>Open in Memories</span></button>
          </div>
        </div>
      </div></div>
    `;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#day-mem-bg')?.addEventListener('click', (e) => { if (e.target.id === 'day-mem-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    root.querySelector('#dm-add-ev')?.addEventListener('click', () => { close(); openEventModal(isoDate); });
    root.querySelector('#dm-open-mem')?.addEventListener('click', () => { close(); navigate(`/memories?date=${isoDate}`); });
  };

  const render = () => {
    const visible = items.filter((i) => filters[i.source]);
    const [y, m] = cursorDate.split('-').map(Number);
    const titleLabel = view === 'month' ? `${MONTH_NAMES[m - 1]} ${y}` : (view === 'day' ? cursorDate : `Week of ${getRange().start}`);

    let bodyHtml = '';
    if (view === 'month') {
      const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const cells = [];
      for (let i = 0; i < firstDow; i++) cells.push('<div style="min-height:84px;background:transparent;"></div>');
      for (let d = 1; d <= lastDay; d++) {
        const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const dayItems = visible.filter((it) => it.date === iso);
        const memCount = dayItems.filter((it) => it.source === 'MEMORY').length;
        cells.push(`
          <div style="min-height:88px;padding:6px;border-radius:8px;border:1px solid ${iso === today ? 'var(--accent)' : 'var(--border-subtle)'};background:${iso === today ? 'var(--accent-soft)' : 'var(--bg-input)'};cursor:pointer;" data-pick-day="${iso}">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
              <span style="font-size:0.75rem;font-weight:700;">${d}</span>
              ${memCount > 0 ? `<span class="cal-mem-indicator" title="${memCount} saved ${memCount === 1 ? 'memory' : 'memories'}">${icon('camera')}<span>${memCount}</span></span>` : ''}
            </div>
            ${dayItems.slice(0, 3).map((it) => `<div style="font-size:0.68rem;padding:2px 5px;border-radius:4px;margin-bottom:2px;background:${escapeHtml(it.colorHex)}26;color:var(--text-primary);border-left:3px solid ${escapeHtml(it.colorHex)};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(it.title)}</div>`).join('')}
            ${dayItems.length > 3 ? `<div class="text-muted" style="font-size:0.65rem;">+${dayItems.length - 3} more</div>` : ''}
          </div>
        `);
      }
      bodyHtml = `
        <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-bottom:6px;text-align:center;font-size:0.72rem;font-weight:700;color:var(--text-muted);">${WEEKDAYS.map((w) => `<div>${w}</div>`).join('')}</div>
        <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;">${cells.join('')}</div>
      `;
    } else {
      bodyHtml = visible.length ? `
        <div class="kv-list">${visible.map((it) => `
          <div class="kv-row">
            <div>
              <div class="row" style="gap:8px;"><span class="cat-dot" style="background:${escapeHtml(it.colorHex)};"></span><span class="font-mono text-muted" style="font-size:0.78rem;">${it.date} ${it.startTime || ''}</span><span class="badge badge-neutral">${it.source}</span></div>
              <strong style="display:block;margin-top:3px;">${escapeHtml(it.title)}</strong>
              ${it.description ? `<span class="text-muted" style="font-size:0.8rem;">${escapeHtml(it.description)}</span>` : ''}
            </div>
            ${it.editable ? `<button type="button" class="btn-icon" data-edit-ev="${it.id}">${icon('edit')}</button>` : ''}
          </div>`).join('')}
        </div>
      ` : `<div class="empty-state">${icon('calendar')}<strong>No items scheduled for this ${view}</strong></div>`;
    }

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div><h1>Calendar</h1><p>Unified view of custom events, tasks, learning sessions, goals, and saved memories.</p></div>
          <div class="row">
            <div class="tabs">
              ${['month', 'week', 'day'].map((v) => `<button type="button" class="tab-btn${view === v ? ' active' : ''}" data-cview="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}
            </div>
            <button type="button" class="btn btn-primary" id="cal-add-btn">${icon('plus')}<span>Add Event</span></button>
          </div>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:14px;">
            <div class="row">
              <button type="button" class="btn-icon" id="cal-prev">${icon('chevronLeft')}</button>
              <strong style="font-size:1.05rem;">${escapeHtml(titleLabel)}</strong>
              <button type="button" class="btn-icon" id="cal-next">${icon('chevronRight')}</button>
              <button type="button" class="btn btn-ghost btn-sm" id="cal-today">Today</button>
            </div>
            <div class="chip-row">
              ${[['CUSTOM', 'Events'], ['TASK', 'Tasks'], ['GOAL', 'Goals'], ['MEMORY', 'Memories']].map(([k, l]) => `<button type="button" class="chip-toggle${filters[k] ? ' active' : ''}" data-cflt="${k}">${l}</button>`).join('')}
              <button type="button" class="btn btn-ghost btn-sm" id="cal-mem-only">${icon('camera')}<span>Memories Only</span></button>
            </div>
          </div>
          ${bodyHtml}
        </div>
      </section>
    `;

    container.querySelector('#cal-add-btn')?.addEventListener('click', () => openEventModal(cursorDate));
    container.querySelectorAll('[data-cview]').forEach((b) => b.addEventListener('click', () => { view = b.getAttribute('data-cview'); load(); }));
    container.querySelectorAll('[data-cflt]').forEach((b) => b.addEventListener('click', () => { const k = b.getAttribute('data-cflt'); filters[k] = !filters[k]; render(); }));
    container.querySelector('#cal-mem-only')?.addEventListener('click', () => {
      const alreadyOnly = filters.MEMORY && !filters.CUSTOM && !filters.TASK && !filters.GOAL;
      if (alreadyOnly) { filters = { CUSTOM: true, TASK: true, GOAL: true, MEMORY: true }; }
      else { filters = { CUSTOM: false, TASK: false, GOAL: false, MEMORY: true }; }
      render();
    });
    container.querySelector('#cal-today')?.addEventListener('click', () => { cursorDate = today; load(); });
    container.querySelector('#cal-prev')?.addEventListener('click', () => {
      cursorDate = view === 'month' ? `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}-01` : shiftIsoDate(cursorDate, view === 'week' ? -7 : -1);
      load();
    });
    container.querySelector('#cal-next')?.addEventListener('click', () => {
      cursorDate = view === 'month' ? `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01` : shiftIsoDate(cursorDate, view === 'week' ? 7 : 1);
      load();
    });
    container.querySelectorAll('[data-pick-day]').forEach((c) => c.addEventListener('click', () => openDayMemoriesOrAddModal(c.getAttribute('data-pick-day'))));
    container.querySelectorAll('[data-edit-ev]').forEach((b) => b.addEventListener('click', () => {
      const ev = items.find((x) => x.id === b.getAttribute('data-edit-ev'));
      if (ev) openEventModal(ev.date, ev);
    }));
  };

  await load();
}
