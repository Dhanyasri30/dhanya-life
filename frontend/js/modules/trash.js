import { api } from '../api.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';

const TYPE_LABELS = {
  TASK: 'Task',
  JOURNAL: 'Journal Entry',
  CALENDAR_EVENT: 'Calendar Event',
  GOAL: 'Goal',
  HABIT: 'Habit',
  MEMORY: 'Memory',
  WATER_LOG: 'Water Log',
  FITNESS_LOG: 'Fitness Log',
  SLEEP_LOG: 'Sleep Log',
  WEIGHT_LOG: 'Weight Log',
  MEAL_LOG: 'Meal Log',
  MOOD_LOG: 'Mood Log',
  TRANSACTION: 'Transaction',
  SAVINGS_DEPOSIT: 'Savings Deposit',
  CUSTOM_QUOTE: 'Custom Quote',
  JAVA_TOPIC: 'Java Topic',
  CODING_PROBLEM: 'Coding Problem'
};

function fmtDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return iso; }
}

export async function renderTrash(container) {
  let items = [];
  let typeFilter = '';

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Recently Deleted...</p></div></div>`;

  const load = async () => {
    try {
      items = await api.get('/api/trash');
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load Recently Deleted.')}</span></div>`;
    }
  };

  const render = () => {
    const types = Array.from(new Set(items.map((i) => i.entityType))).sort();
    const visible = typeFilter ? items.filter((i) => i.entityType === typeFilter) : items;

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Recently Deleted</h1>
            <p>Deleted items are kept safely here for 30 days. Restore any item or permanently delete it when ready.</p>
          </div>
          <div class="row" style="gap:8px;">
            ${types.length > 1 ? `
              <select class="select" id="tr-filter" style="max-width:190px;">
                <option value="">All types (${items.length})</option>
                ${types.map((t) => `<option value="${escapeHtml(t)}"${typeFilter === t ? ' selected' : ''}>${escapeHtml(TYPE_LABELS[t] || t)}</option>`).join('')}
              </select>
            ` : ''}
            ${items.length ? `<button type="button" class="btn btn-danger btn-sm" id="tr-empty">${icon('trash')}<span>Empty Trash</span></button>` : ''}
          </div>
        </div>

        <div class="card">
          ${visible.length ? `
            <div class="kv-list">
              ${visible.map((it) => `
                <div class="kv-row has-hover-actions" style="gap:12px;align-items:center;">
                  <div style="min-width:0;flex:1;">
                    <div class="row" style="gap:8px;margin-bottom:4px;">
                      <span class="badge badge-neutral">${escapeHtml(TYPE_LABELS[it.entityType] || it.entityType)}</span>
                      <strong style="word-break:break-word;">${escapeHtml(it.title)}</strong>
                    </div>
                    ${it.summary ? `<div class="text-secondary" style="font-size:0.82rem;">${escapeHtml(it.summary)}</div>` : ''}
                    <div class="text-muted" style="font-size:0.74rem;margin-top:4px;">
                      Deleted ${escapeHtml(fmtDate(it.deletedAt))} · Auto-expires ${escapeHtml(fmtDate(it.expiresAt))}
                    </div>
                  </div>
                  <div class="item-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-restore="${it.id}" title="Restore item">
                      ${icon('rotateCcw')}<span>Restore</span>
                    </button>
                    <button type="button" class="btn-icon btn-icon-danger" data-perm-del="${it.id}" title="Delete permanently">
                      ${icon('trash')}
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="empty-state" style="padding:44px 20px;">
              ${icon('trash')}
              <strong>Recently Deleted is empty</strong>
              <p class="text-muted">Items you delete from any module appear here for 30 days so you can restore them anytime.</p>
            </div>
          `}
        </div>
      </section>
    `;

    container.querySelector('#tr-filter')?.addEventListener('change', (e) => {
      typeFilter = e.target.value;
      render();
    });

    container.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-restore');
      try {
        await api.post(`/api/trash/${id}/restore`, {});
        showToast('Item restored successfully!', 'success');
        await load();
      } catch (err) {
        showToast(err.message || 'Could not restore item.', 'error');
      }
    }));

    container.querySelectorAll('[data-perm-del]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-perm-del');
      const ok = await confirmDelete({
        title: 'Delete Permanently',
        message: 'Are you sure you want to permanently delete this item?',
        detail: 'Any attached archived memory photographs will also be permanently erased from disk.',
        confirmLabel: 'Delete Permanently',
        permanent: true
      });
      if (!ok) return;
      try {
        await api.delete(`/api/trash/${id}`);
        showToast('Item permanently deleted.', 'success');
        await load();
      } catch (err) {
        showToast(err.message || 'Could not permanently delete item.', 'error');
      }
    }));

    container.querySelector('#tr-empty')?.addEventListener('click', async () => {
      const ok = await confirmDelete({
        title: 'Empty Recently Deleted',
        message: 'Are you sure you want to permanently delete all items in Recently Deleted?',
        detail: `This will permanently remove ${items.length} item${items.length === 1 ? '' : 's'} and any archived photos.`,
        confirmLabel: 'Empty Trash',
        permanent: true
      });
      if (!ok) return;
      try {
        await api.delete('/api/trash');
        showToast('Recently Deleted emptied.', 'success');
        await load();
      } catch (err) {
        showToast(err.message || 'Could not empty trash.', 'error');
      }
    });
  };

  await load();
}
