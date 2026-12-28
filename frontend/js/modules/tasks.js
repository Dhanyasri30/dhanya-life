import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatDateTime } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso, shiftIsoDate } from '../utils/date-helpers.js';

const PRIORITY_RANK = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export async function renderTasks(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const tf = state.settings?.general?.timeFormat || '12H';
  const today = getTodayIso(tz);

  let activeTab = 'tasks'; // tasks | review | reports
  let selectedDate = today;
  let categories = [];
  let dayBundle = null;
  let reportData = null;

  // Filters
  let search = '';
  let statusFilter = 'ALL';
  let priorityFilter = 'ALL';
  let categoryFilter = 'ALL';
  let sortBy = 'manual';

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Task Manager...</p></div></div>`;

  const loadData = async () => {
    try {
      const [cats, bundle] = await Promise.all([
        api.get('/api/tasks/categories'),
        api.get(`/api/tasks/day?date=${encodeURIComponent(selectedDate)}`)
      ]);
      categories = cats;
      dayBundle = bundle;
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load tasks.')}</span></div>`;
    }
  };

  const loadReport = async (days = 7) => {
    const start = shiftIsoDate(selectedDate, -(days - 1));
    try {
      reportData = await api.get(`/api/tasks/report?start=${start}&end=${selectedDate}`);
      render();
    } catch (err) {
      showToast(err.message || 'Could not load report.', 'error');
    }
  };

  const openModal = (html, onBind) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="t-modal-bg"><div class="modal-dialog">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#t-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 't-modal-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    onBind(root, close);
  };

  const openTaskModal = (existing = null) => {
    openModal(`
      <div class="modal-header">
        <h3>${existing ? 'Edit Task' : 'Plan Manual Task'}</h3>
        <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
      </div>
      <form id="task-form" class="stack" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="tk-title">Task Title</label>
          <input class="input" id="tk-title" required maxlength="200" value="${escapeHtml(existing?.title || '')}" placeholder="What do you plan to complete?">
        </div>
        <div class="form-group">
          <label class="form-label" for="tk-desc">Description</label>
          <textarea class="textarea" id="tk-desc" maxlength="1000" placeholder="Optional details...">${escapeHtml(existing?.description || '')}</textarea>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="tk-date">Date</label>
            <input class="input" id="tk-date" type="date" required value="${escapeHtml(existing?.taskDate || selectedDate)}">
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-prio">Priority</label>
            <select class="select" id="tk-prio">
              ${['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => `<option value="${p}"${(existing?.priority || 'MEDIUM') === p ? ' selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-cat">Category</label>
            <select class="select" id="tk-cat">
              <option value="">Uncategorized</option>
              ${categories.map((c) => `<option value="${c.id}"${existing?.categoryId === c.id ? ' selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-start">Start Time (optional)</label>
            <input class="input" id="tk-start" type="time" value="${escapeHtml(existing?.startTime || '')}">
          </div>
          <div class="form-group">
            <label class="form-label" for="tk-deadline">Deadline (optional)</label>
            <input class="input" id="tk-deadline" type="time" value="${escapeHtml(existing?.deadlineTime || '')}">
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Add Task'}</button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelector('#task-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const catVal = root.querySelector('#tk-cat').value;
        const payload = {
          title: root.querySelector('#tk-title').value.trim(),
          description: root.querySelector('#tk-desc').value.trim(),
          taskDate: root.querySelector('#tk-date').value,
          priority: root.querySelector('#tk-prio').value,
          categoryId: catVal || null,
          startTime: root.querySelector('#tk-start').value || '',
          deadlineTime: root.querySelector('#tk-deadline').value || ''
        };
        try {
          if (existing) {
            await api.put(`/api/tasks/${existing.id}`, payload);
            showToast('Task updated!', 'success');
          } else {
            await api.post('/api/tasks', payload);
            showToast('Task added as PENDING.', 'success');
          }
          selectedDate = payload.taskDate;
          close();
          await loadData();
        } catch (err) {
          showToast(err.message || 'Could not save task.', 'error');
        }
      });
    });
  };

  const openCarryModal = (task) => {
    const defaultTarget = shiftIsoDate(task.taskDate, 1);
    openModal(`
      <div class="modal-header">
        <h3>Carry Forward Task</h3>
        <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
      </div>
      <p class="text-secondary" style="font-size:0.86rem;margin-bottom:14px;">
        Creates a <strong>new PENDING task record</strong> for <strong>${escapeHtml(task.title)}</strong> on the target date. The original record on ${escapeHtml(task.taskDate)} is preserved intact in history.
      </p>
      <form id="carry-form">
        <div class="form-group">
          <label class="form-label" for="cf-date">Target Date</label>
          <input class="input" id="cf-date" type="date" required value="${defaultTarget}">
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${icon('forward')}<span>Carry Forward</span></button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelector('#carry-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const targetDate = root.querySelector('#cf-date').value;
        try {
          await api.post(`/api/tasks/${task.id}/carry-forward`, { targetDate });
          showToast(`Copied to ${targetDate}! Original preserved.`, 'success');
          close();
          await loadData();
        } catch (err) {
          showToast(err.message || 'Carry forward failed.', 'error');
        }
      });
    });
  };

  const openLogsModal = async (task) => {
    try {
      const logs = await api.get(`/api/tasks/${task.id}/logs`);
      const rows = logs.length ? logs.map((l) => `
        <div class="kv-row" style="align-items:flex-start;">
          <div>
            <strong style="font-size:0.82rem;">${escapeHtml(l.action.replace(/_/g, ' '))}</strong>
            <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(l.details || '')}</div>
          </div>
          <span class="text-muted" style="font-size:0.74rem;white-space:nowrap;">${escapeHtml(formatDateTime(l.createdAt, tz, tf))}</span>
        </div>
      `).join('') : '<p class="text-muted">No audit logs yet.</p>';
      openModal(`
        <div class="modal-header">
          <div><h3>Task History</h3><p class="card-subtitle">${escapeHtml(task.title)}</p></div>
          <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
        </div>
        <div class="kv-list" style="max-height:320px;overflow-y:auto;">${rows}</div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Close</button></div>
      `, () => {});
    } catch (err) {
      showToast(err.message || 'Could not load task logs.', 'error');
    }
  };

  const openCategoriesModal = () => {
    const draw = (root, close) => {
      root.innerHTML = `
        <div class="modal-backdrop" id="t-modal-bg">
          <div class="modal-dialog">
            <div class="modal-header">
              <h3>Task Categories</h3>
              <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
            </div>
            <form id="cat-add-form" class="row" style="margin-bottom:14px;">
              <input class="input" id="cat-name" placeholder="New category name" required maxlength="60" style="flex:1;">
              <input type="color" id="cat-color" class="color-picker-input" value="#3B82F6" style="width:44px;height:40px;">
              <button type="submit" class="btn btn-primary btn-sm">Add</button>
            </form>
            <div class="kv-list" style="max-height:260px;overflow-y:auto;">
              ${categories.map((c) => `
                <div class="kv-row">
                  <span class="row" style="gap:8px;"><span class="cat-dot" style="background:${escapeHtml(c.colorHex)};"></span><strong>${escapeHtml(c.name)}</strong></span>
                  <button type="button" class="btn-icon" data-del-cat="${c.id}" aria-label="Delete category">${icon('trash')}</button>
                </div>
              `).join('')}
            </div>
            <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Done</button></div>
          </div>
        </div>
      `;
      root.querySelector('#t-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 't-modal-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
      root.querySelector('#cat-add-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.post('/api/tasks/categories', {
            name: root.querySelector('#cat-name').value.trim(),
            colorHex: root.querySelector('#cat-color').value
          });
          categories = await api.get('/api/tasks/categories');
          draw(root, close);
          await loadData();
        } catch (err) {
          showToast(err.message || 'Could not add category.', 'error');
        }
      });
      root.querySelectorAll('[data-del-cat]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            await api.delete(`/api/tasks/categories/${b.getAttribute('data-del-cat')}`);
            categories = await api.get('/api/tasks/categories');
            draw(root, close);
            await loadData();
          } catch (err) {
            showToast(err.message || 'Could not delete category.', 'error');
          }
        });
      });
    };
    const root = document.getElementById('modal-root');
    draw(root, () => { root.innerHTML = ''; });
  };

  const getFilteredTasks = () => {
    let list = [...(dayBundle?.tasks || [])];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));
    }
    if (statusFilter !== 'ALL') list = list.filter((t) => t.status === statusFilter);
    if (priorityFilter !== 'ALL') list = list.filter((t) => t.priority === priorityFilter);
    if (categoryFilter !== 'ALL') list = list.filter((t) => (t.categoryId || 'NONE') === categoryFilter);

    if (sortBy === 'priority') {
      list.sort((a, b) => (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9));
    } else if (sortBy === 'category') {
      list.sort((a, b) => a.categoryName.localeCompare(b.categoryName));
    } else if (sortBy === 'time') {
      list.sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'));
    }
    return list;
  };

  const exportCsv = async () => {
    try {
      const all = await api.get('/api/tasks/export');
      const header = ['Date', 'Title', 'Description', 'Status', 'Priority', 'Category', 'StartTime', 'DeadlineTime', 'CarriedFrom', 'CarriedTo'];
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = all.map((t) => [t.taskDate, t.title, t.description, t.status, t.priority, t.categoryName, t.startTime || '', t.deadlineTime || '', t.carriedFromTaskId || '', t.carriedToDate || ''].map(esc).join(','));
      const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dhanya-tasks-${today}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Exported ${all.length} task records to CSV.`, 'success');
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error');
    }
  };

  const renderTaskRow = (t, idx, total, allowReorder) => `
    <article class="task-item status-${escapeHtml(t.status)}">
      <div class="task-main">
        <div class="task-title">${escapeHtml(t.title)}</div>
        ${t.description ? `<div class="task-desc">${escapeHtml(t.description)}</div>` : ''}
        <div class="task-meta">
          <span class="badge prio-${escapeHtml(t.priority)}">${escapeHtml(t.priority)}</span>
          <span class="badge badge-neutral"><span class="cat-dot" style="background:${escapeHtml(t.categoryColor)};"></span>${escapeHtml(t.categoryName)}</span>
          ${t.startTime ? `<span class="font-mono">${escapeHtml(t.startTime)}${t.deadlineTime ? ' – ' + escapeHtml(t.deadlineTime) : ''}</span>` : (t.deadlineTime ? `<span class="font-mono">Due ${escapeHtml(t.deadlineTime)}</span>` : '')}
          ${t.carriedFromTaskId ? '<span class="badge badge-accent">Carried In</span>' : ''}
          ${t.carriedToDate ? `<span class="badge badge-neutral">Copied → ${escapeHtml(t.carriedToDate)}</span>` : ''}
        </div>
      </div>

      <div class="task-controls">
        <div class="status-pills" role="group" aria-label="Task status">
          ${[
            ['PENDING', 'Pending'],
            ['COMPLETED', 'Done'],
            ['NOT_COMPLETED', 'Missed']
          ].map(([code, lbl]) => `
            <button type="button"
                    class="status-pill${t.status === code ? ` active-${code}` : ''}"
                    data-status-id="${t.id}" data-status-val="${code}">${lbl}</button>
          `).join('')}
        </div>
        <div class="row" style="gap:2px;">
          ${allowReorder ? `
            <button type="button" class="btn-icon" data-tk-up="${t.id}" ${idx === 0 ? 'disabled' : ''} title="Move up">${icon('arrowUp')}</button>
            <button type="button" class="btn-icon" data-tk-down="${t.id}" ${idx === total - 1 ? 'disabled' : ''} title="Move down">${icon('arrowDown')}</button>
          ` : ''}
          ${t.status !== 'COMPLETED' ? `<button type="button" class="btn-icon" data-carry="${t.id}" title="Carry forward to another date">${icon('forward')}</button>` : ''}
          <button type="button" class="btn-icon" data-logs="${t.id}" title="View audit history">${icon('history')}</button>
          <button type="button" class="btn-icon" data-edit="${t.id}" title="Edit task">${icon('edit')}</button>
          <button type="button" class="btn-icon" data-del="${t.id}" title="Delete task">${icon('trash')}</button>
        </div>
      </div>
    </article>
  `;

  const render = () => {
    const s = dayBundle?.summary || { total: 0, completed: 0, pending: 0, notCompleted: 0, completionPercentage: 0 };
    const filtered = getFilteredTasks();
    const allowReorder = sortBy === 'manual' && statusFilter === 'ALL' && priorityFilter === 'ALL' && categoryFilter === 'ALL' && !search.trim();
    const review = dayBundle?.review || { reviewNote: '', reviewCompleted: false };

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Task Manager</h1>
            <p>Manual daily task tracking — routines are excluded, statuses never auto-complete, and history is preserved forever.</p>
          </div>
          <div class="row">
            <div class="date-nav">
              <button type="button" class="btn-icon" id="date-prev" aria-label="Previous day" style="width:30px;height:30px;">${icon('chevronLeft')}</button>
              <input type="date" id="date-picker" value="${escapeHtml(selectedDate)}" aria-label="Select date">
              <button type="button" class="btn-icon" id="date-next" aria-label="Next day" style="width:30px;height:30px;">${icon('chevronRight')}</button>
              ${selectedDate !== today ? '<button type="button" class="btn btn-ghost btn-sm" id="date-today">Today</button>' : ''}
            </div>
            <button type="button" class="btn btn-secondary" id="manage-cats-btn">${icon('tag')}<span>Categories</span></button>
            <button type="button" class="btn btn-primary" id="add-task-btn">${icon('plus')}<span>Add Task</span></button>
          </div>
        </div>

        <!-- Daily Summary Strip -->
        <div class="grid grid-4" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Planned Tasks</div><div class="stat-value">${s.total}</div><div class="stat-foot">${escapeHtml(selectedDate)}</div></article>
          <article class="stat-card"><div class="stat-label">Completed</div><div class="stat-value" style="color:var(--status-success);">${s.completed}</div><div class="stat-foot">Manually marked done</div></article>
          <article class="stat-card"><div class="stat-label">Pending / Missed</div><div class="stat-value">${s.pending} / <span style="color:var(--status-danger);">${s.notCompleted}</span></div><div class="stat-foot">Never auto-deleted</div></article>
          <article class="stat-card">
            <div class="stat-label">Completion Rate</div>
            <div class="stat-value">${s.completionPercentage}%</div>
            <div class="progress-track"><div class="progress-fill" style="width:${s.completionPercentage}%;"></div></div>
          </article>
        </div>

        <div class="row-between" style="margin-bottom:18px;">
          <div class="tabs" role="tablist">
            <button type="button" class="tab-btn${activeTab === 'tasks' ? ' active' : ''}" data-tab="tasks">Tasks (${s.total})</button>
            <button type="button" class="tab-btn${activeTab === 'review' ? ' active' : ''}" data-tab="review">Nightly Review${review.reviewCompleted ? ' ✓' : ''}</button>
            <button type="button" class="tab-btn${activeTab === 'reports' ? ' active' : ''}" data-tab="reports">Reports &amp; History</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="export-csv-btn">${icon('download')}<span>Export CSV</span></button>
        </div>

        ${activeTab === 'tasks' ? `
          <div class="card">
            <div class="toolbar">
              <div class="search-box">
                ${icon('search')}
                <input class="input" id="tk-search" placeholder="Search tasks..." value="${escapeHtml(search)}">
              </div>
              <select class="select" id="flt-status" style="width:auto;">
                <option value="ALL"${statusFilter === 'ALL' ? ' selected' : ''}>All Statuses</option>
                <option value="PENDING"${statusFilter === 'PENDING' ? ' selected' : ''}>Pending</option>
                <option value="COMPLETED"${statusFilter === 'COMPLETED' ? ' selected' : ''}>Completed</option>
                <option value="NOT_COMPLETED"${statusFilter === 'NOT_COMPLETED' ? ' selected' : ''}>Not Completed</option>
              </select>
              <select class="select" id="flt-prio" style="width:auto;">
                <option value="ALL"${priorityFilter === 'ALL' ? ' selected' : ''}>All Priorities</option>
                ${['URGENT', 'HIGH', 'MEDIUM', 'LOW'].map((p) => `<option value="${p}"${priorityFilter === p ? ' selected' : ''}>${p}</option>`).join('')}
              </select>
              <select class="select" id="flt-cat" style="width:auto;">
                <option value="ALL"${categoryFilter === 'ALL' ? ' selected' : ''}>All Categories</option>
                <option value="NONE"${categoryFilter === 'NONE' ? ' selected' : ''}>Uncategorized</option>
                ${categories.map((c) => `<option value="${c.id}"${categoryFilter === c.id ? ' selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
              </select>
              <select class="select" id="flt-sort" style="width:auto;">
                <option value="manual"${sortBy === 'manual' ? ' selected' : ''}>Manual Order</option>
                <option value="priority"${sortBy === 'priority' ? ' selected' : ''}>Priority</option>
                <option value="category"${sortBy === 'category' ? ' selected' : ''}>Category</option>
                <option value="time"${sortBy === 'time' ? ' selected' : ''}>Start Time</option>
              </select>
            </div>

            <div class="task-list">
              ${filtered.length ? filtered.map((t, i) => renderTaskRow(t, i, filtered.length, allowReorder)).join('') : `
                <div class="empty-state">
                  ${icon('checkSquare')}
                  <strong>${s.total === 0 ? 'No tasks planned for this date' : 'No tasks match your filters'}</strong>
                  <p>${s.total === 0 ? 'Click "Add Task" to plan your day manually.' : 'Try clearing search or filter dropdowns.'}</p>
                </div>
              `}
            </div>
          </div>
        ` : ''}

        ${activeTab === 'review' ? `
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Nightly Daily Review — ${escapeHtml(selectedDate)}</h2>
                <p class="card-subtitle">Recommended time: ${escapeHtml(state.settings?.rules?.nightlyReviewTime || '21:40')} · Completion % = (Completed / Total Planned) × 100</p>
              </div>
              ${review.reviewCompleted ? '<span class="badge badge-success">Review Completed</span>' : '<span class="badge badge-warning">In Progress</span>'}
            </div>

            <div class="alert alert-info" style="margin-bottom:16px;">
              ${icon('info')}
              <span>${s.total === 0 ? 'No tasks planned on this date.' : `Formula: (${s.completed} / ${s.total}) × 100 = <strong>${s.completionPercentage}%</strong> (${s.pending} pending, ${s.notCompleted} not completed).`}</span>
            </div>

            ${(dayBundle?.tasks || []).length ? `
              <div class="task-list" style="margin-bottom:18px;">
                ${(dayBundle.tasks).map((t, i) => renderTaskRow(t, i, dayBundle.tasks.length, false)).join('')}
              </div>
            ` : ''}

            <form id="review-form" class="stack" style="gap:12px;">
              <div class="form-group">
                <label class="form-label" for="rev-note">Daily Reflection Note</label>
                <textarea class="textarea" id="rev-note" maxlength="1500" placeholder="What went well today? What should carry forward tomorrow?">${escapeHtml(review.reviewNote || '')}</textarea>
              </div>
              <div class="row-between">
                <label class="row" style="font-size:0.86rem;cursor:pointer;">
                  <input type="checkbox" id="rev-complete" ${review.reviewCompleted ? 'checked' : ''}> Mark nightly review completed
                </label>
                <button type="submit" class="btn btn-primary">${icon('save')}<span>Save Daily Review</span></button>
              </div>
            </form>
          </div>
        ` : ''}

        ${activeTab === 'reports' ? `
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Historical Task Reports</h2>
                <p class="card-subtitle">Real records only — routine activities are strictly excluded</p>
              </div>
              <div class="row">
                <button type="button" class="btn btn-secondary btn-sm" id="rep-7">Last 7 Days</button>
                <button type="button" class="btn btn-secondary btn-sm" id="rep-30">Last 30 Days</button>
              </div>
            </div>
            ${reportData ? `
              <div class="grid grid-4" style="margin-bottom:16px;">
                <div class="phase-item"><strong>Total Planned</strong><span>${reportData.overall.total} tasks</span></div>
                <div class="phase-item"><strong>Completed</strong><span>${reportData.overall.completed} tasks</span></div>
                <div class="phase-item"><strong>Not Completed</strong><span>${reportData.overall.notCompleted} tasks</span></div>
                <div class="phase-item"><strong>Completion Rate</strong><span>${reportData.overall.completionPercentage}%</span></div>
              </div>
              ${reportData.dailyBreakdown.length ? `
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Date</th><th>Total</th><th>Completed</th><th>Pending</th><th>Missed</th><th>Completion %</th></tr></thead>
                    <tbody>
                      ${reportData.dailyBreakdown.map((b) => `
                        <tr>
                          <td class="font-mono"><a href="#" data-jump-date="${b.date}">${b.date}</a></td>
                          <td>${b.total}</td>
                          <td style="color:var(--status-success);font-weight:600;">${b.completed}</td>
                          <td>${b.pending}</td>
                          <td style="color:var(--status-danger);">${b.notCompleted}</td>
                          <td><strong>${b.completionPercentage}%</strong></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              ` : `<div class="empty-state">${icon('fileText')}<strong>No tasks recorded between ${reportData.startDate} and ${reportData.endDate}</strong></div>`}
            ` : '<p class="text-muted">Loading report...</p>'}
          </div>
        ` : ''}
      </section>
    `;

    // Bind navigation & actions
    container.querySelector('#date-prev')?.addEventListener('click', () => { selectedDate = shiftIsoDate(selectedDate, -1); loadData(); });
    container.querySelector('#date-next')?.addEventListener('click', () => { selectedDate = shiftIsoDate(selectedDate, 1); loadData(); });
    container.querySelector('#date-today')?.addEventListener('click', () => { selectedDate = today; loadData(); });
    container.querySelector('#date-picker')?.addEventListener('change', (e) => { if (e.target.value) { selectedDate = e.target.value; loadData(); } });

    container.querySelector('#add-task-btn')?.addEventListener('click', () => openTaskModal(null));
    container.querySelector('#manage-cats-btn')?.addEventListener('click', openCategoriesModal);
    container.querySelector('#export-csv-btn')?.addEventListener('click', exportCsv);

    container.querySelectorAll('[data-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.getAttribute('data-tab');
        if (activeTab === 'reports') loadReport(7);
        else render();
      });
    });

    container.querySelector('#tk-search')?.addEventListener('input', (e) => { search = e.target.value; render(); container.querySelector('#tk-search')?.focus(); });
    container.querySelector('#flt-status')?.addEventListener('change', (e) => { statusFilter = e.target.value; render(); });
    container.querySelector('#flt-prio')?.addEventListener('change', (e) => { priorityFilter = e.target.value; render(); });
    container.querySelector('#flt-cat')?.addEventListener('change', (e) => { categoryFilter = e.target.value; render(); });
    container.querySelector('#flt-sort')?.addEventListener('change', (e) => { sortBy = e.target.value; render(); });

    container.querySelectorAll('[data-status-id]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.getAttribute('data-status-id');
        const status = b.getAttribute('data-status-val');
        try {
          await api.patch(`/api/tasks/${id}/status`, { status });
          await loadData();
        } catch (err) {
          showToast(err.message || 'Status update failed.', 'error');
        }
      });
    });

    container.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = dayBundle?.tasks.find((x) => x.id === b.getAttribute('data-edit'));
        if (t) openTaskModal(t);
      });
    });
    container.querySelectorAll('[data-carry]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = dayBundle?.tasks.find((x) => x.id === b.getAttribute('data-carry'));
        if (t) openCarryModal(t);
      });
    });
    container.querySelectorAll('[data-logs]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = dayBundle?.tasks.find((x) => x.id === b.getAttribute('data-logs'));
        if (t) openLogsModal(t);
      });
    });
    container.querySelectorAll('[data-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!(await confirmDelete({ title: 'Delete Task', message: 'Are you sure you want to delete this item?' }))) return;
        try {
          await api.delete(`/api/tasks/${b.getAttribute('data-del')}`);
          showToast('Task deleted.', 'success');
          await loadData();
        } catch (err) {
          showToast(err.message || 'Delete failed.', 'error');
        }
      });
    });

    const moveTask = async (id, delta) => {
      const list = dayBundle?.tasks || [];
      const idx = list.findIndex((x) => x.id === id);
      const tgt = idx + delta;
      if (idx < 0 || tgt < 0 || tgt >= list.length) return;
      const ids = list.map((x) => x.id);
      [ids[idx], ids[tgt]] = [ids[tgt], ids[idx]];
      try {
        await api.put(`/api/tasks/day/${selectedDate}/reorder`, { taskIds: ids });
        await loadData();
      } catch (err) {
        showToast(err.message || 'Reorder failed.', 'error');
      }
    };
    container.querySelectorAll('[data-tk-up]').forEach((b) => b.addEventListener('click', () => moveTask(b.getAttribute('data-tk-up'), -1)));
    container.querySelectorAll('[data-tk-down]').forEach((b) => b.addEventListener('click', () => moveTask(b.getAttribute('data-tk-down'), 1)));

    container.querySelector('#review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/api/tasks/review', {
          planDate: selectedDate,
          reviewNote: container.querySelector('#rev-note').value.trim(),
          markCompleted: container.querySelector('#rev-complete').checked
        });
        showToast('Daily review saved!', 'success');
        await loadData();
      } catch (err) {
        showToast(err.message || 'Could not save review.', 'error');
      }
    });

    container.querySelector('#rep-7')?.addEventListener('click', () => loadReport(7));
    container.querySelector('#rep-30')?.addEventListener('click', () => loadReport(30));
    container.querySelectorAll('[data-jump-date]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        selectedDate = a.getAttribute('data-jump-date');
        activeTab = 'tasks';
        loadData();
      });
    });
  };

  await loadData();
}
