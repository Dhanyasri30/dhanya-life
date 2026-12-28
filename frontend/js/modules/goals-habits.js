import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso, shiftIsoDate } from '../utils/date-helpers.js';

export async function renderGoalsHabits(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  let activeTab = 'goals'; // goals | habits
  let goals = [];
  let habits = [];

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Goals &amp; Habits...</p></div></div>`;

  const load = async () => {
    try {
      const [g, h] = await Promise.all([api.get('/api/goals'), api.get(`/api/habits?today=${today}`)]);
      goals = g; habits = h;
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load Goals & Habits.')}</span></div>`;
    }
  };

  const openModal = (html, onBind) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="gh-bg"><div class="modal-dialog">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#gh-bg')?.addEventListener('click', (e) => { if (e.target.id === 'gh-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    onBind(root, close);
  };

  const render = () => {
    const last14 = Array.from({ length: 14 }, (_, i) => shiftIsoDate(today, i - 13));

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div><h1>Goals &amp; Habits</h1><p>Long-term milestones and daily/weekly habits tracked independently from manual tasks.</p></div>
          <div class="row">
            <div class="tabs">
              <button type="button" class="tab-btn${activeTab === 'goals' ? ' active' : ''}" data-ght="goals">Goals (${goals.length})</button>
              <button type="button" class="tab-btn${activeTab === 'habits' ? ' active' : ''}" data-ght="habits">Habits (${habits.length})</button>
            </div>
            <button type="button" class="btn btn-primary" id="gh-add-btn">${icon('plus')}<span>${activeTab === 'goals' ? 'New Goal' : 'New Habit'}</span></button>
          </div>
        </div>

        ${activeTab === 'goals' ? `
          <div class="stack">
            ${goals.length ? goals.map((g) => `
              <article class="card">
                <div class="row-between" style="margin-bottom:8px;">
                  <div>
                    <div class="row" style="gap:8px;">
                      <h2 class="card-title">${escapeHtml(g.title)}</h2>
                      <span class="badge ${g.status === 'COMPLETED' ? 'badge-success' : 'badge-accent'}">${g.status}</span>
                      ${g.targetDate ? `<span class="badge badge-neutral font-mono">Target ${g.targetDate}</span>` : ''}
                    </div>
                    ${g.description ? `<p class="card-subtitle">${escapeHtml(g.description)}</p>` : ''}
                  </div>
                  <div class="item-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-add-ms="${g.id}">${icon('plus')}<span>Milestone</span></button>
                    <button type="button" class="btn btn-secondary btn-sm" data-gstatus="${g.id}" data-next="${g.status === 'COMPLETED' ? 'ACTIVE' : 'COMPLETED'}">${g.status === 'COMPLETED' ? 'Reopen' : 'Complete'}</button>
                    <button type="button" class="btn-icon" data-edit-goal="${g.id}" title="Edit goal">${icon('edit')}</button>
                    <button type="button" class="btn-icon btn-icon-danger" data-del-goal="${g.id}" title="Delete goal">${icon('trash')}</button>
                  </div>
                </div>
                <div class="row-between" style="font-size:0.78rem;margin-bottom:6px;"><span class="text-muted">Progress</span><strong>${g.progressPct}%</strong></div>
                <div class="progress-track" style="margin-bottom:12px;"><div class="progress-fill" style="width:${g.progressPct}%;${g.status === 'COMPLETED' ? 'background:var(--status-success);' : ''}"></div></div>
                ${g.milestones.length ? `
                  <div class="kv-list">${g.milestones.map((m) => `
                    <div class="kv-row">
                      <label class="row" style="cursor:pointer;gap:10px;">
                        <input type="checkbox" data-toggle-ms="${m.id}" ${m.completed ? 'checked' : ''}>
                        <span style="${m.completed ? 'text-decoration:line-through;color:var(--text-muted);' : ''}">${escapeHtml(m.title)}</span>
                      </label>
                      <div class="item-actions">
                        <button type="button" class="btn-icon" style="width:28px;height:28px;" data-edit-ms="${m.id}" data-gid="${g.id}" title="Edit milestone">${icon('edit')}</button>
                        <button type="button" class="btn-icon btn-icon-danger" style="width:28px;height:28px;" data-del-ms="${m.id}" title="Delete milestone">${icon('trash')}</button>
                      </div>
                    </div>`).join('')}
                  </div>
                ` : '<span class="text-muted" style="font-size:0.78rem;">No milestones added yet.</span>'}
              </article>
            `).join('') : `<div class="card"><div class="empty-state">${icon('target')}<strong>No 2027 goals created yet</strong><p>Click "New Goal" to define your major milestones.</p></div></div>`}
          </div>
        ` : `
          <div class="stack">
            ${habits.length ? habits.map((h) => {
              const doneSet = new Set(h.completedDatesLast14 || []);
              const doneToday = doneSet.has(today);
              return `
                <article class="card">
                  <div class="row-between" style="margin-bottom:12px;">
                    <div>
                      <div class="row" style="gap:8px;"><span class="cat-dot" style="background:${escapeHtml(h.colorHex)};"></span><h2 class="card-title">${escapeHtml(h.title)}</h2><span class="badge badge-neutral">${h.frequency}</span></div>
                      <p class="card-subtitle">${h.completedLast14Count} / 14 days completed${h.description ? ' · ' + escapeHtml(h.description) : ''}</p>
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn ${doneToday ? 'btn-secondary' : 'btn-primary'} btn-sm" data-hb-toggle="${h.id}" data-hb-date="${today}" data-hb-next="${!doneToday}">
                        ${doneToday ? `${icon('checkCircle')}<span>Done Today</span>` : 'Mark Done'}
                      </button>
                      <button type="button" class="btn-icon" data-edit-hb="${h.id}" title="Edit habit">${icon('edit')}</button>
                      <button type="button" class="btn-icon btn-icon-danger" data-del-hb="${h.id}" title="Delete habit">${icon('trash')}</button>
                    </div>
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:4px;">
                    ${last14.map((d) => {
                      const ok = doneSet.has(d);
                      return `<button type="button" data-hb-toggle="${h.id}" data-hb-date="${d}" data-hb-next="${!ok}" title="${d}: ${ok ? 'Completed' : 'Not done'}" style="height:26px;border-radius:6px;border:1px solid ${ok ? 'transparent' : 'var(--border-default)'};background:${ok ? escapeHtml(h.colorHex) : 'var(--bg-input)'};font-size:0.65rem;color:${ok ? '#fff' : 'var(--text-muted)'};">${d.slice(8)}</button>`;
                    }).join('')}
                  </div>
                </article>
              `;
            }).join('') : `<div class="card"><div class="empty-state">${icon('flame')}<strong>No habits added yet</strong><p>Click "New Habit" to build daily consistency.</p></div></div>`}
          </div>
        `}
      </section>
    `;

    container.querySelectorAll('[data-ght]').forEach((b) => b.addEventListener('click', () => { activeTab = b.getAttribute('data-ght'); render(); }));

    container.querySelector('#gh-add-btn')?.addEventListener('click', () => {
      if (activeTab === 'goals') {
        openModal(`
          <div class="modal-header"><h3>New 2027 Goal</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
          <form id="g-form" class="stack" style="gap:12px;">
            <div class="form-group"><label class="form-label">Goal Title</label><input class="input" id="g-title" required maxlength="160" placeholder="e.g., Build & deploy 3 Java projects"></div>
            <div class="form-group"><label class="form-label">Description</label><textarea class="textarea" id="g-desc" maxlength="1000"></textarea></div>
            <div class="form-group"><label class="form-label">Target Date (optional)</label><input class="input" id="g-date" type="date"></div>
            <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Create Goal</button></div>
          </form>
        `, (root, close) => {
          root.querySelector('#g-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await api.post('/api/goals', {
              title: root.querySelector('#g-title').value.trim(),
              description: root.querySelector('#g-desc').value.trim(),
              targetDate: root.querySelector('#g-date').value || null,
              status: 'ACTIVE', progressPct: 0
            });
            showToast('Goal created!', 'success'); close(); await load();
          });
        });
      } else {
        openModal(`
          <div class="modal-header"><h3>New Habit</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
          <form id="h-form" class="stack" style="gap:12px;">
            <div class="form-group"><label class="form-label">Habit Title</label><input class="input" id="h-title" required maxlength="120" placeholder="e.g., Read 15 pages"></div>
            <div class="form-group"><label class="form-label">Description</label><input class="input" id="h-desc" maxlength="400"></div>
            <div class="form-grid">
              <div class="form-group"><label class="form-label">Frequency</label><select class="select" id="h-freq"><option value="DAILY">DAILY</option><option value="WEEKLY">WEEKLY</option></select></div>
              <div class="form-group"><label class="form-label">Color</label><input type="color" id="h-col" class="color-picker-input" value="#10B981"></div>
            </div>
            <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Add Habit</button></div>
          </form>
        `, (root, close) => {
          root.querySelector('#h-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await api.post('/api/habits', {
              title: root.querySelector('#h-title').value.trim(),
              description: root.querySelector('#h-desc').value.trim(),
              frequency: root.querySelector('#h-freq').value,
              targetPerPeriod: 1,
              colorHex: root.querySelector('#h-col').value
            });
            showToast('Habit added!', 'success'); close(); await load();
          });
        });
      }
    });

    container.querySelectorAll('[data-add-ms]').forEach((b) => b.addEventListener('click', () => {
      const gid = b.getAttribute('data-add-ms');
      openModal(`
        <div class="modal-header"><h3>Add Milestone</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="ms-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Milestone Title</label><input class="input" id="ms-title" required maxlength="160"></div>
          <div class="form-group"><label class="form-label">Target Date (optional)</label><input class="input" id="ms-date" type="date"></div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Add</button></div>
        </form>
      `, (root, close) => {
        root.querySelector('#ms-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          await api.post(`/api/goals/${gid}/milestones`, { title: root.querySelector('#ms-title').value.trim(), targetDate: root.querySelector('#ms-date').value || null });
          close(); await load();
        });
      });
    }));

    container.querySelectorAll('[data-toggle-ms]').forEach((chk) => chk.addEventListener('change', async () => {
      await api.patch(`/api/goals/milestones/${chk.getAttribute('data-toggle-ms')}`, { completed: chk.checked });
      await load();
    }));
    container.querySelectorAll('[data-edit-ms]').forEach((b) => b.addEventListener('click', () => {
      const g = goals.find((x) => x.id === b.getAttribute('data-gid'));
      const ms = g?.milestones.find((x) => x.id === b.getAttribute('data-edit-ms'));
      if (!ms) return;
      openModal(`
        <div class="modal-header"><h3>Edit Milestone</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="mse-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Milestone Title</label><input class="input" id="mse-title" required maxlength="160" value="${escapeHtml(ms.title)}"></div>
          <div class="form-group"><label class="form-label">Target Date (optional)</label><input class="input" id="mse-date" type="date" value="${escapeHtml(ms.targetDate || '')}"></div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form>
      `, (root, close) => {
        root.querySelector('#mse-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          await api.put(`/api/goals/milestones/${ms.id}`, { title: root.querySelector('#mse-title').value.trim(), targetDate: root.querySelector('#mse-date').value || null });
          showToast('Milestone updated!', 'success'); close(); await load();
        });
      });
    }));
    container.querySelectorAll('[data-del-ms]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Milestone', message: 'Are you sure you want to delete this item?', detail: 'This will remove the milestone from this goal.' }))) return;
      await api.delete(`/api/goals/milestones/${b.getAttribute('data-del-ms')}`);
      showToast('Milestone deleted.', 'success'); await load();
    }));
    container.querySelectorAll('[data-edit-goal]').forEach((b) => b.addEventListener('click', () => {
      const g = goals.find((x) => x.id === b.getAttribute('data-edit-goal'));
      if (!g) return;
      openModal(`
        <div class="modal-header"><h3>Edit Goal</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="ge-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Goal Title</label><input class="input" id="ge-title" required maxlength="160" value="${escapeHtml(g.title)}"></div>
          <div class="form-group"><label class="form-label">Description</label><textarea class="textarea" id="ge-desc" maxlength="1000">${escapeHtml(g.description || '')}</textarea></div>
          <div class="form-group"><label class="form-label">Target Date (optional)</label><input class="input" id="ge-date" type="date" value="${escapeHtml(g.targetDate || '')}"></div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      `, (root, close) => {
        root.querySelector('#ge-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          await api.put(`/api/goals/${g.id}`, {
            title: root.querySelector('#ge-title').value.trim(),
            description: root.querySelector('#ge-desc').value.trim(),
            targetDate: root.querySelector('#ge-date').value || null,
            status: g.status, progressPct: g.progressPct
          });
          showToast('Goal updated!', 'success'); close(); await load();
        });
      });
    }));
    container.querySelectorAll('[data-gstatus]').forEach((b) => b.addEventListener('click', async () => {
      const g = goals.find((x) => x.id === b.getAttribute('data-gstatus'));
      const next = b.getAttribute('data-next');
      await api.put(`/api/goals/${g.id}`, { title: g.title, description: g.description, targetDate: g.targetDate, status: next, progressPct: next === 'COMPLETED' ? 100 : g.progressPct });
      await load();
    }));
    container.querySelectorAll('[data-del-goal]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Goal', message: 'Are you sure you want to delete this item?' }))) return;
      await api.delete(`/api/goals/${b.getAttribute('data-del-goal')}`);
      showToast('Goal moved to Recently Deleted.', 'success'); await load();
    }));

    container.querySelectorAll('[data-hb-toggle]').forEach((b) => b.addEventListener('click', async () => {
      await api.post(`/api/habits/${b.getAttribute('data-hb-toggle')}/toggle`, { logDate: b.getAttribute('data-hb-date'), completed: b.getAttribute('data-hb-next') === 'true' });
      await load();
    }));
    container.querySelectorAll('[data-edit-hb]').forEach((b) => b.addEventListener('click', () => {
      const h = habits.find((x) => x.id === b.getAttribute('data-edit-hb'));
      if (!h) return;
      openModal(`
        <div class="modal-header"><h3>Edit Habit</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="he-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Habit Title</label><input class="input" id="he-title" required maxlength="120" value="${escapeHtml(h.title)}"></div>
          <div class="form-group"><label class="form-label">Description</label><input class="input" id="he-desc" maxlength="400" value="${escapeHtml(h.description || '')}"></div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Frequency</label><select class="select" id="he-freq"><option value="DAILY"${h.frequency === 'DAILY' ? ' selected' : ''}>DAILY</option><option value="WEEKLY"${h.frequency === 'WEEKLY' ? ' selected' : ''}>WEEKLY</option></select></div>
            <div class="form-group"><label class="form-label">Color</label><input type="color" id="he-col" class="color-picker-input" value="${escapeHtml(h.colorHex || '#10B981')}"></div>
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      `, (root, close) => {
        root.querySelector('#he-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          await api.put(`/api/habits/${h.id}`, {
            title: root.querySelector('#he-title').value.trim(),
            description: root.querySelector('#he-desc').value.trim(),
            frequency: root.querySelector('#he-freq').value,
            targetPerPeriod: h.targetPerPeriod || 1,
            colorHex: root.querySelector('#he-col').value
          });
          showToast('Habit updated!', 'success'); close(); await load();
        });
      });
    }));
    container.querySelectorAll('[data-del-hb]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Habit', message: 'Are you sure you want to delete this item?' }))) return;
      await api.delete(`/api/habits/${b.getAttribute('data-del-hb')}`);
      showToast('Habit moved to Recently Deleted.', 'success'); await load();
    }));
  };

  await load();
}
