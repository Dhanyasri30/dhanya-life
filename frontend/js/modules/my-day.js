import { api } from '../api.js';
import { state } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatLongDate } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso, classifyRoutineActivities } from '../utils/date-helpers.js';

export async function renderMyDay(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading My Day...</p></div></div>`;

  let overview = null;
  let dayBundle = null;

  const load = async () => {
    try {
      const [ov, db] = await Promise.all([
        api.get(`/api/dashboard/overview?date=${today}`),
        api.get(`/api/tasks/day?date=${today}`)
      ]);
      overview = ov;
      dayBundle = db;
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load My Day.')}</span></div>`;
    }
  };

  const render = () => {
    const q = overview.dailyQuote;
    const s = dayBundle.summary;
    const routine = overview.activeRoutine;
    const enabledActs = (routine?.activities || []).filter((a) => a.enabled);
    const { currentId, upcomingId } = classifyRoutineActivities(enabledActs, tz);

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>My Day</h1>
            <p>${escapeHtml(formatLongDate(new Date(), tz))} · Focus on today’s routine blocks and manual tasks.</p>
          </div>
          <div class="row">
            <button type="button" class="btn btn-secondary" data-go="routine">${icon('clock')}<span>Edit Routine</span></button>
            <button type="button" class="btn btn-primary" data-go="tasks">${icon('checkSquare')}<span>Full Task Manager</span></button>
          </div>
        </div>

        ${q ? `
          <div class="quote-card" style="margin-bottom:20px;">
            <p class="quote-text">“${escapeHtml(q.text)}”</p>
            <div class="quote-meta">
              <span>— ${escapeHtml(q.author)} · <span class="badge badge-neutral">${escapeHtml(q.category)}</span></span>
              <div class="quote-actions">
                <button type="button" class="btn-icon${q.favorite ? ' fav-active' : ''}" id="md-fav-btn" title="Favorite quote">${icon('heart')}</button>
                <button type="button" class="btn-icon" id="md-copy-btn" title="Copy quote">${icon('copy')}</button>
              </div>
            </div>
          </div>
        ` : ''}

        <div class="grid grid-2" style="align-items:start;">
          <!-- Left: Today's Manual Tasks -->
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Today’s Manual Tasks</h2>
                <p class="card-subtitle">${s.completed} of ${s.total} completed (${s.completionPercentage}%) · Separate from routine</p>
              </div>
              <span class="badge badge-accent">${s.pending} Pending</span>
            </div>

            <div class="progress-track" style="margin-bottom:16px;">
              <div class="progress-fill" style="width:${s.completionPercentage}%;"></div>
            </div>

            <form id="md-quick-task" class="row" style="margin-bottom:16px;">
              <input class="input" id="md-task-title" placeholder="Add a manual task for today..." required maxlength="200" style="flex:1;">
              <select class="select" id="md-task-prio" style="width:112px;">
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
                <option value="LOW">Low</option>
              </select>
              <button type="submit" class="btn btn-primary btn-sm">${icon('plus')}<span>Add</span></button>
            </form>

            <div class="task-list">
              ${dayBundle.tasks.length ? dayBundle.tasks.map((t) => `
                <article class="task-item has-hover-actions status-${escapeHtml(t.status)}" style="padding:11px 13px;">
                  <div class="task-main">
                    <div class="task-title">${escapeHtml(t.title)}</div>
                    <div class="task-meta" style="margin-top:5px;">
                      <span class="badge prio-${escapeHtml(t.priority)}">${escapeHtml(t.priority)}</span>
                      <span class="badge badge-neutral"><span class="cat-dot" style="background:${escapeHtml(t.categoryColor)};"></span>${escapeHtml(t.categoryName)}</span>
                    </div>
                  </div>
                  <div class="row" style="gap:6px;flex-wrap:nowrap;">
                    <div class="status-pills">
                      ${[['PENDING', 'Pending'], ['COMPLETED', 'Done'], ['NOT_COMPLETED', 'Missed']].map(([code, lbl]) => `
                        <button type="button" class="status-pill${t.status === code ? ` active-${code}` : ''}" data-md-status="${t.id}" data-val="${code}">${lbl}</button>
                      `).join('')}
                    </div>
                    <div class="item-actions">
                      <button type="button" class="btn-icon" data-md-edit="${t.id}" title="Edit task">${icon('edit')}</button>
                      <button type="button" class="btn-icon btn-icon-danger" data-md-del="${t.id}" title="Delete task">${icon('trash')}</button>
                    </div>
                  </div>
                </article>
              `).join('') : `
                <div class="empty-state">
                  ${icon('checkSquare')}
                  <strong>No tasks planned yet for today</strong>
                  <p>Use the quick-add box above to plan your day.</p>
                </div>
              `}
            </div>
          </div>

          <!-- Right: Today's Routine Blocks -->
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Today’s Routine: ${escapeHtml(routine?.name || 'Schedule')}</h2>
                <p class="card-subtitle">Recurring template · Excluded from manual task counts</p>
              </div>
              <span class="badge badge-success">Active</span>
            </div>

            <div class="timeline-list">
              ${enabledActs.length ? enabledActs.map((a) => `
                <div class="timeline-item compact${a.id === currentId ? ' is-current' : ''}">
                  <div class="timeline-time">${escapeHtml(a.timeLabel)}</div>
                  <div class="timeline-content">
                    <strong>${escapeHtml(a.title)}</strong>
                    ${a.description ? `<span>${escapeHtml(a.description)}</span>` : ''}
                  </div>
                  <div>
                    ${a.id === currentId ? '<span class="badge badge-accent">Now</span>' : (a.id === upcomingId ? '<span class="badge badge-warning">Next</span>' : '')}
                  </div>
                </div>
              `).join('') : '<p class="text-muted">No enabled activities in your active template.</p>'}
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => navigate(b.getAttribute('data-go'))));

    container.querySelector('#md-fav-btn')?.addEventListener('click', async () => {
      try {
        await api.post(`/api/quotes/${q.id}/favorite`, {});
        await load();
      } catch (err) {
        showToast(err.message || 'Could not update favorite.', 'error');
      }
    });

    container.querySelector('#md-copy-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(`“${q.text}” — ${q.author}`);
        showToast('Quote copied!', 'success');
      } catch {
        showToast('Copy not available in this browser context.', 'info');
      }
    });

    container.querySelector('#md-quick-task')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = container.querySelector('#md-task-title').value.trim();
      const priority = container.querySelector('#md-task-prio').value;
      if (!title) return;
      try {
        await api.post('/api/tasks', { title, taskDate: today, priority, description: '' });
        showToast('Task added to today!', 'success');
        await load();
      } catch (err) {
        showToast(err.message || 'Could not add task.', 'error');
      }
    });

    container.querySelectorAll('[data-md-status]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          await api.patch(`/api/tasks/${b.getAttribute('data-md-status')}/status`, { status: b.getAttribute('data-val') });
          await load();
        } catch (err) {
          showToast(err.message || 'Status update failed.', 'error');
        }
      });
    });

    container.querySelectorAll('[data-md-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = dayBundle.tasks.find((x) => x.id === b.getAttribute('data-md-edit'));
        if (!t) return;
        const root = document.getElementById('modal-root');
        root.innerHTML = `
          <div class="modal-backdrop" id="mde-bg"><div class="modal-dialog">
            <div class="modal-header"><h3>Edit Task</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
            <form id="mde-form" class="stack" style="gap:12px;">
              <div class="form-group"><label class="form-label">Task Title</label><input class="input" id="mde-title" required maxlength="200" value="${escapeHtml(t.title)}"></div>
              <div class="form-grid">
                <div class="form-group"><label class="form-label">Priority</label><select class="select" id="mde-prio">${['LOW','MEDIUM','HIGH','URGENT'].map((p) => `<option value="${p}"${t.priority === p ? ' selected' : ''}>${p}</option>`).join('')}</select></div>
                <div class="form-group"><label class="form-label">Date</label><input class="input" id="mde-date" type="date" required value="${escapeHtml(t.taskDate)}"></div>
              </div>
              <div class="form-group"><label class="form-label">Description</label><textarea class="textarea" id="mde-desc" maxlength="1000">${escapeHtml(t.description || '')}</textarea></div>
              <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
            </form>
          </div></div>`;
        const close = () => { root.innerHTML = ''; };
        root.querySelector('#mde-bg')?.addEventListener('click', (e) => { if (e.target.id === 'mde-bg') close(); });
        root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
        root.querySelector('#mde-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api.put(`/api/tasks/${t.id}`, {
              title: root.querySelector('#mde-title').value.trim(),
              priority: root.querySelector('#mde-prio').value,
              taskDate: root.querySelector('#mde-date').value,
              description: root.querySelector('#mde-desc').value.trim(),
              categoryId: t.categoryId || null,
              startTime: t.startTime || '',
              deadlineTime: t.deadlineTime || ''
            });
            showToast('Task updated!', 'success'); close(); await load();
          } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
        });
      });
    });

    container.querySelectorAll('[data-md-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!(await confirmDelete({ title: 'Delete Task', message: 'Are you sure you want to delete this item?' }))) return;
        try {
          await api.delete(`/api/tasks/${b.getAttribute('data-md-del')}`);
          showToast('Task moved to Recently Deleted.', 'success');
          await load();
        } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
      });
    });
  };

  await load();
}
