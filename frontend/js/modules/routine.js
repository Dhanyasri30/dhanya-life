import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { classifyRoutineActivities } from '../utils/date-helpers.js';

export async function renderRoutine(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  let templates = [];
  let selectedId = null;

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading daily routines...</p></div></div>`;

  const load = async (keepId = null) => {
    try {
      templates = await api.get('/api/routines/templates');
      if (keepId && templates.some((t) => t.id === keepId)) {
        selectedId = keepId;
      } else {
        const active = templates.find((t) => t.active);
        selectedId = active ? active.id : (templates[0]?.id || null);
      }
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load routines.')}</span></div>`;
    }
  };

  const openModal = (html, onBind) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="r-modal-bg"><div class="modal-dialog">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#r-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'r-modal-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    onBind(root, close);
  };

  const openTemplateModal = (existing = null) => {
    openModal(`
      <div class="modal-header">
        <h3>${existing ? 'Edit Routine Template' : 'New Routine Template'}</h3>
        <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
      </div>
      <form id="tpl-form" class="stack" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="tpl-name">Template Name</label>
          <input class="input" id="tpl-name" required maxlength="100" value="${escapeHtml(existing?.name || '')}" placeholder="e.g., Exam Prep Day">
        </div>
        <div class="form-group">
          <label class="form-label" for="tpl-type">Template Type</label>
          <select class="select" id="tpl-type">
            ${['COLLEGE_DAY', 'SUNDAY', 'HOLIDAY', 'CUSTOM'].map((t) => `<option value="${t}"${(existing?.templateType || 'CUSTOM') === t ? ' selected' : ''}>${t.replace('_', ' ')}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="tpl-desc">Description</label>
          <textarea class="textarea" id="tpl-desc" maxlength="300" placeholder="Short description...">${escapeHtml(existing?.description || '')}</textarea>
        </div>
        ${!existing ? `
        <label class="row" style="font-size:0.86rem;cursor:pointer;">
          <input type="checkbox" id="tpl-active"> Set as active routine right away
        </label>` : ''}
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Create Template'}</button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelector('#tpl-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          name: root.querySelector('#tpl-name').value.trim(),
          templateType: root.querySelector('#tpl-type').value,
          description: root.querySelector('#tpl-desc').value.trim()
        };
        try {
          if (existing) {
            await api.put(`/api/routines/templates/${existing.id}`, payload);
            showToast('Template updated!', 'success');
            close();
            await load(existing.id);
          } else {
            payload.setActive = !!root.querySelector('#tpl-active')?.checked;
            const created = await api.post('/api/routines/templates', payload);
            showToast('Template created!', 'success');
            close();
            await load(created.id);
          }
        } catch (err) {
          showToast(err.message || 'Failed to save template.', 'error');
        }
      });
    });
  };

  const openActivityModal = (templateId, existing = null) => {
    openModal(`
      <div class="modal-header">
        <h3>${existing ? 'Edit Routine Activity' : 'Add Routine Activity'}</h3>
        <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
      </div>
      <form id="act-form" class="stack" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="act-title">Activity Title</label>
          <input class="input" id="act-title" required maxlength="160" value="${escapeHtml(existing?.title || '')}" placeholder="e.g., Java learning">
        </div>
        <div class="form-group">
          <label class="form-label" for="act-label">Display Time Label</label>
          <input class="input" id="act-label" required maxlength="64" value="${escapeHtml(existing?.timeLabel || '')}" placeholder="e.g., 7:30–8:20 PM or Daytime">
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="act-start">Start Time (24h, optional)</label>
            <input class="input" id="act-start" type="time" value="${escapeHtml(existing?.startTime || '')}">
          </div>
          <div class="form-group">
            <label class="form-label" for="act-end">End Time (24h, optional)</label>
            <input class="input" id="act-end" type="time" value="${escapeHtml(existing?.endTime || '')}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="act-desc">Description</label>
          <textarea class="textarea" id="act-desc" maxlength="500" placeholder="Optional notes...">${escapeHtml(existing?.description || '')}</textarea>
        </div>
        <div class="row" style="gap:18px;">
          <label class="row" style="font-size:0.86rem;cursor:pointer;">
            <input type="checkbox" id="act-enabled" ${existing ? (existing.enabled ? 'checked' : '') : 'checked'}> Enabled
          </label>
          <label class="row" style="font-size:0.86rem;cursor:pointer;">
            <input type="checkbox" id="act-reminder" ${existing?.reminderEnabled ? 'checked' : ''}> Optional reminder
          </label>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Save Activity' : 'Add Activity'}</button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelector('#act-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          title: root.querySelector('#act-title').value.trim(),
          timeLabel: root.querySelector('#act-label').value.trim(),
          startTime: root.querySelector('#act-start').value || '',
          endTime: root.querySelector('#act-end').value || '',
          description: root.querySelector('#act-desc').value.trim(),
          enabled: root.querySelector('#act-enabled').checked,
          reminderEnabled: root.querySelector('#act-reminder').checked
        };
        try {
          if (existing) {
            await api.put(`/api/routines/activities/${existing.id}`, payload);
            showToast('Activity updated!', 'success');
          } else {
            await api.post(`/api/routines/templates/${templateId}/activities`, payload);
            showToast('Activity added!', 'success');
          }
          close();
          await load(templateId);
        } catch (err) {
          showToast(err.message || 'Could not save activity.', 'error');
        }
      });
    });
  };

  const render = () => {
    const currentTpl = templates.find((t) => t.id === selectedId);
    const acts = currentTpl?.activities || [];
    const { currentId, upcomingId } = currentTpl?.active ? classifyRoutineActivities(acts, tz) : { currentId: null, upcomingId: null };

    const tplTabs = templates.map((t) => `
      <button type="button" class="template-tab${t.id === selectedId ? ' active' : ''}" data-select-tpl="${t.id}">
        <span>${escapeHtml(t.name)}</span>
        ${t.active ? '<span class="badge badge-success">Active</span>' : ''}
      </button>
    `).join('');

    const actRows = acts.length ? acts.map((a, idx) => {
      const isCur = a.id === currentId;
      const isNext = a.id === upcomingId;
      return `
        <div class="timeline-item${isCur ? ' is-current' : ''}${!a.enabled ? ' is-disabled' : ''}">
          <div class="timeline-time">${escapeHtml(a.timeLabel)}</div>
          <div class="timeline-content">
            <div class="row" style="gap:7px;">
              <strong>${escapeHtml(a.title)}</strong>
              ${isCur ? '<span class="badge badge-accent">Now</span>' : ''}
              ${isNext ? '<span class="badge badge-warning">Up Next</span>' : ''}
              ${a.reminderEnabled ? `<span class="badge badge-neutral" title="Reminder enabled">${icon('bell')}</span>` : ''}
              ${!a.enabled ? '<span class="badge badge-neutral">Disabled</span>' : ''}
            </div>
            ${a.description ? `<span>${escapeHtml(a.description)}</span>` : ''}
          </div>
          <div class="timeline-actions">
            <button type="button" class="btn-icon" data-move-up="${a.id}" ${idx === 0 ? 'disabled' : ''} title="Move up" aria-label="Move up">${icon('arrowUp')}</button>
            <button type="button" class="btn-icon" data-move-down="${a.id}" ${idx === acts.length - 1 ? 'disabled' : ''} title="Move down" aria-label="Move down">${icon('arrowDown')}</button>
            <button type="button" class="btn-icon" data-toggle-act="${a.id}" title="${a.enabled ? 'Disable' : 'Enable'}" aria-label="Toggle enabled">${icon(a.enabled ? 'eye' : 'eyeOff')}</button>
            <button type="button" class="btn-icon" data-edit-act="${a.id}" title="Edit" aria-label="Edit activity">${icon('edit')}</button>
            <button type="button" class="btn-icon" data-del-act="${a.id}" title="Delete" aria-label="Delete activity">${icon('trash')}</button>
          </div>
        </div>
      `;
    }).join('') : `
      <div class="empty-state">
        ${icon('clock')}
        <strong>No activities in this template</strong>
        <p>Click "Add Activity" to build your recurring schedule.</p>
      </div>
    `;

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Daily Routine</h1>
            <p>Recurring schedule templates kept strictly separate from manual daily tasks.</p>
          </div>
          <div class="row">
            <button type="button" class="btn btn-secondary" id="new-tpl-btn">${icon('plus')}<span>New Template</span></button>
            ${currentTpl ? `<button type="button" class="btn btn-primary" id="add-act-btn">${icon('plus')}<span>Add Activity</span></button>` : ''}
          </div>
        </div>

        <div class="template-tabs">${tplTabs}</div>

        ${currentTpl ? `
          <div class="card">
            <div class="card-header">
              <div>
                <div class="row" style="gap:8px;">
                  <h2 class="card-title">${escapeHtml(currentTpl.name)}</h2>
                  <span class="badge badge-neutral">${escapeHtml(currentTpl.templateType.replace('_', ' '))}</span>
                  ${currentTpl.active ? '<span class="badge badge-success">Active on Dashboard</span>' : ''}
                </div>
                <p class="card-subtitle">${escapeHtml(currentTpl.description || 'Recurring daily routine template')} · ${acts.filter((a) => a.enabled).length} enabled / ${acts.length} total</p>
              </div>
              <div class="row">
                ${!currentTpl.active ? `<button type="button" class="btn btn-primary btn-sm" id="activate-tpl-btn">${icon('check')}<span>Set Active</span></button>` : ''}
                <button type="button" class="btn btn-secondary btn-sm" id="edit-tpl-btn">${icon('edit')}<span>Edit Template</span></button>
                <button type="button" class="btn btn-danger btn-sm" id="del-tpl-btn" ${templates.length <= 1 ? 'disabled' : ''}>${icon('trash')}</button>
              </div>
            </div>

            <div class="timeline-list">${actRows}</div>
          </div>
        ` : ''}
      </section>
    `;

    container.querySelectorAll('[data-select-tpl]').forEach((b) => {
      b.addEventListener('click', () => { selectedId = b.getAttribute('data-select-tpl'); render(); });
    });

    container.querySelector('#new-tpl-btn')?.addEventListener('click', () => openTemplateModal(null));
    container.querySelector('#edit-tpl-btn')?.addEventListener('click', () => openTemplateModal(currentTpl));
    container.querySelector('#add-act-btn')?.addEventListener('click', () => openActivityModal(currentTpl.id, null));

    container.querySelector('#activate-tpl-btn')?.addEventListener('click', async () => {
      try {
        await api.post(`/api/routines/templates/${currentTpl.id}/activate`, {});
        showToast(`"${currentTpl.name}" is now your active routine!`, 'success');
        await load(currentTpl.id);
      } catch (err) {
        showToast(err.message || 'Could not activate template.', 'error');
      }
    });

    container.querySelector('#del-tpl-btn')?.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Template', message: `Are you sure you want to delete "${currentTpl.name}"?`, detail: 'All routine activities inside this template will also be removed.' }))) return;
      try {
        await api.delete(`/api/routines/templates/${currentTpl.id}`);
        showToast('Template deleted.', 'success');
        await load();
      } catch (err) {
        showToast(err.message || 'Could not delete template.', 'error');
      }
    });

    container.querySelectorAll('[data-edit-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = acts.find((x) => x.id === b.getAttribute('data-edit-act'));
        if (act) openActivityModal(currentTpl.id, act);
      });
    });

    container.querySelectorAll('[data-toggle-act]').forEach((b) => {
      b.addEventListener('click', async () => {
        const act = acts.find((x) => x.id === b.getAttribute('data-toggle-act'));
        if (!act) return;
        try {
          await api.put(`/api/routines/activities/${act.id}`, {
            title: act.title, timeLabel: act.timeLabel, startTime: act.startTime || '',
            endTime: act.endTime || '', description: act.description,
            enabled: !act.enabled, reminderEnabled: act.reminderEnabled
          });
          await load(currentTpl.id);
        } catch (err) {
          showToast(err.message || 'Update failed.', 'error');
        }
      });
    });

    container.querySelectorAll('[data-del-act]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!(await confirmDelete({ title: 'Delete Activity', message: 'Are you sure you want to delete this item?' }))) return;
        try {
          await api.delete(`/api/routines/activities/${b.getAttribute('data-del-act')}`);
          showToast('Activity removed.', 'success');
          await load(currentTpl.id);
        } catch (err) {
          showToast(err.message || 'Delete failed.', 'error');
        }
      });
    });

    const move = async (id, delta) => {
      const idx = acts.findIndex((x) => x.id === id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= acts.length) return;
      const ids = acts.map((x) => x.id);
      [ids[idx], ids[target]] = [ids[target], ids[idx]];
      try {
        await api.put(`/api/routines/templates/${currentTpl.id}/reorder`, { activityIds: ids });
        await load(currentTpl.id);
      } catch (err) {
        showToast(err.message || 'Reorder failed.', 'error');
      }
    };
    container.querySelectorAll('[data-move-up]').forEach((b) => b.addEventListener('click', () => move(b.getAttribute('data-move-up'), -1)));
    container.querySelectorAll('[data-move-down]').forEach((b) => b.addEventListener('click', () => move(b.getAttribute('data-move-down'), 1)));
  };

  await load();
}
