import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

const MOODS = ['', 'GREAT', 'GOOD', 'OKAY', 'TIRED', 'STRESSED', 'LOW'];

export async function renderJournal(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  let entries = [];
  let search = '';
  let editing = null;

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Daily Journal...</p></div></div>`;

  const load = async () => {
    try {
      entries = await api.get(`/api/journal${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`);
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load journal.')}</span></div>`;
    }
  };

  const render = () => {
    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div><h1>Daily Journal</h1><p>Private personal reflections isolated strictly to your authenticated account.</p></div>
          ${editing ? `<button type="button" class="btn btn-secondary btn-sm" id="jr-new-btn">${icon('plus')}<span>New Entry</span></button>` : ''}
        </div>

        <div class="grid grid-2" style="align-items:start;">
          <div class="card">
            <h2 class="card-title" style="margin-bottom:14px;">${editing ? 'Edit Entry' : 'Write Today’s Reflection'}</h2>
            <form id="jr-form" class="stack" style="gap:12px;">
              <div class="form-grid">
                <div class="form-group"><label class="form-label">Date</label><input class="input" id="jr-date" type="date" required value="${escapeHtml(editing?.entryDate || today)}"></div>
                <div class="form-group"><label class="form-label">Mood</label><select class="select" id="jr-mood">${MOODS.map((m) => `<option value="${m}"${(editing?.mood || '') === m ? ' selected' : ''}>${m || 'None'}</option>`).join('')}</select></div>
              </div>
              <div class="form-group"><label class="form-label">Title</label><input class="input" id="jr-title" required maxlength="180" value="${escapeHtml(editing?.title || '')}" placeholder="Headline for your day..."></div>
              <div class="form-group"><label class="form-label">Tags (comma-separated)</label><input class="input" id="jr-tags" maxlength="300" value="${escapeHtml(editing?.tagsCsv || '')}" placeholder="gratitude, java, college"></div>
              <div class="form-group"><label class="form-label">Entry (Markdown / Plain Text)</label><textarea class="textarea" id="jr-content" required maxlength="8000" style="min-height:190px;" placeholder="Write freely about what happened today, lessons learned, and tomorrow’s focus...">${escapeHtml(editing?.content || '')}</textarea></div>
              <div class="row" style="justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">${icon('save')}<span>${editing ? 'Update Entry' : 'Save Entry'}</span></button>
              </div>
            </form>
          </div>

          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">Journal History (${entries.length})</h2></div>
            </div>
            <div class="toolbar">
              <div class="search-box">${icon('search')}<input class="input" id="jr-search" placeholder="Search title, text, or tags..." value="${escapeHtml(search)}"></div>
            </div>
            <div class="stack" style="gap:10px;max-height:540px;overflow-y:auto;">
              ${entries.length ? entries.map((j) => `
                <article style="padding:14px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);">
                  <div class="row-between" style="margin-bottom:6px;">
                    <div class="row" style="gap:6px;"><span class="badge badge-neutral font-mono">${j.entryDate}</span>${j.mood ? `<span class="badge badge-accent">${escapeHtml(j.mood)}</span>` : ''}</div>
                    <div class="row" style="gap:2px;">
                      <button type="button" class="btn-icon" style="width:28px;height:28px;" data-edit-jr="${j.id}">${icon('edit')}</button>
                      <button type="button" class="btn-icon" style="width:28px;height:28px;" data-del-jr="${j.id}">${icon('trash')}</button>
                    </div>
                  </div>
                  <strong style="display:block;font-size:0.94rem;margin-bottom:4px;">${escapeHtml(j.title)}</strong>
                  <p class="text-secondary" style="font-size:0.84rem;white-space:pre-wrap;">${escapeHtml(j.content)}</p>
                  ${j.tagsCsv ? `<div class="row" style="gap:6px;margin-top:8px;">${j.tagsCsv.split(',').map((t) => t.trim()).filter(Boolean).map((t) => `<span class="badge badge-neutral">#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                </article>
              `).join('') : `<div class="empty-state">${icon('bookOpen')}<strong>No journal entries yet</strong></div>`}
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#jr-new-btn')?.addEventListener('click', () => { editing = null; render(); });
    container.querySelector('#jr-search')?.addEventListener('input', (e) => { search = e.target.value; load(); });
    container.querySelector('#jr-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        entryDate: container.querySelector('#jr-date').value,
        mood: container.querySelector('#jr-mood').value,
        title: container.querySelector('#jr-title').value.trim(),
        tagsCsv: container.querySelector('#jr-tags').value.trim(),
        content: container.querySelector('#jr-content').value.trim()
      };
      try {
        if (editing) await api.put(`/api/journal/${editing.id}`, payload);
        else await api.post('/api/journal', payload);
        editing = null;
        showToast('Journal entry saved securely!', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
    container.querySelectorAll('[data-edit-jr]').forEach((b) => b.addEventListener('click', () => {
      editing = entries.find((x) => x.id === b.getAttribute('data-edit-jr')); render();
    }));
    container.querySelectorAll('[data-del-jr]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Journal Entry', message: 'Are you sure you want to delete this item?' }))) return;
      await api.delete(`/api/journal/${b.getAttribute('data-del-jr')}`);
      if (editing?.id === b.getAttribute('data-del-jr')) editing = null;
      showToast('Journal entry moved to Recently Deleted.', 'success');
      await load();
    }));
  };

  await load();
}
