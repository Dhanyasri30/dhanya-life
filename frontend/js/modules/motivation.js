import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

const CATS = ['ALL', 'Discipline', 'Consistency', 'Education', 'Programming', 'Success', 'Health', 'Finance', 'Personal Development'];

export async function renderMotivation(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  let category = 'ALL';
  let favOnly = false;
  let daily = null;
  let quotes = [];

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Motivation Center...</p></div></div>`;

  const load = async () => {
    try {
      const qs = new URLSearchParams();
      if (category !== 'ALL') qs.set('category', category);
      if (favOnly) qs.set('favoritesOnly', 'true');
      const [d, list] = await Promise.all([
        api.get(`/api/quotes/daily?date=${today}`),
        api.get(`/api/quotes${qs.toString() ? '?' + qs.toString() : ''}`)
      ]);
      daily = d; quotes = list;
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load quotes.')}</span></div>`;
    }
  };

  const render = () => {
    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div><h1>Motivation Center</h1><p>Offline curated quote library — one consistent inspiring quote per date.</p></div>
          <button type="button" class="btn btn-primary" id="mv-add-btn">${icon('plus')}<span>Add Custom Quote</span></button>
        </div>

        <div class="quote-card" style="margin-bottom:20px;">
          <div class="row-between">
            <span class="badge badge-accent">${icon('sparkles')} Daily Quote · ${escapeHtml(today)}</span>
            <div class="quote-actions">
              <button type="button" class="btn-icon${daily.favorite ? ' fav-active' : ''}" data-qfav="${daily.id}">${icon('heart')}</button>
              <button type="button" class="btn-icon" data-qcopy="${escapeHtml(daily.text)}" data-qauth="${escapeHtml(daily.author)}">${icon('copy')}</button>
            </div>
          </div>
          <p class="quote-text" style="font-size:1.18rem;">“${escapeHtml(daily.text)}”</p>
          <div class="quote-meta"><span>— ${escapeHtml(daily.author)}</span><span class="badge badge-neutral">${escapeHtml(daily.category)}</span></div>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:14px;">
            <div class="chip-row">${CATS.map((c) => `<button type="button" class="chip-toggle${category === c ? ' active' : ''}" data-qcat="${c}">${c}</button>`).join('')}</div>
            <button type="button" class="chip-toggle${favOnly ? ' active' : ''}" id="mv-fav-only">${icon('heart')} Favorites Only</button>
          </div>
          <div class="grid grid-2">
            ${quotes.length ? quotes.map((q) => `
              <article style="padding:14px;border-radius:10px;border:1px solid var(--border-subtle);background:var(--bg-input);display:flex;flex-direction:column;gap:8px;">
                <p style="font-style:italic;font-size:0.9rem;">“${escapeHtml(q.text)}”</p>
                <div class="row-between text-muted" style="font-size:0.78rem;">
                  <span>— ${escapeHtml(q.author)} · ${escapeHtml(q.category)}</span>
                  <span class="item-actions">
                    <button type="button" class="btn-icon${q.favorite ? ' fav-active' : ''}" style="width:28px;height:28px;" data-qfav="${q.id}" title="Toggle favorite">${icon('heart')}</button>
                    <button type="button" class="btn-icon" style="width:28px;height:28px;" data-qcopy="${escapeHtml(q.text)}" data-qauth="${escapeHtml(q.author)}" title="Copy quote">${icon('copy')}</button>
                    ${q.custom ? `<button type="button" class="btn-icon" style="width:28px;height:28px;" data-qedit="${q.id}" title="Edit custom quote">${icon('edit')}</button><button type="button" class="btn-icon btn-icon-danger" style="width:28px;height:28px;" data-qdel="${q.id}" title="Delete custom quote">${icon('trash')}</button>` : ''}
                  </span>
                </div>
              </article>
            `).join('') : '<p class="text-muted">No quotes match your filter.</p>'}
          </div>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-qcat]').forEach((b) => b.addEventListener('click', () => { category = b.getAttribute('data-qcat'); load(); }));
    container.querySelector('#mv-fav-only')?.addEventListener('click', () => { favOnly = !favOnly; load(); });
    container.querySelectorAll('[data-qfav]').forEach((b) => b.addEventListener('click', async () => { await api.post(`/api/quotes/${b.getAttribute('data-qfav')}/favorite`, {}); await load(); }));
    container.querySelectorAll('[data-qdel]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Custom Quote', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/quotes/${b.getAttribute('data-qdel')}`);
        showToast('Custom quote moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
    container.querySelectorAll('[data-qedit]').forEach((b) => b.addEventListener('click', () => {
      const q = quotes.find((x) => x.id === b.getAttribute('data-qedit'));
      if (!q) return;
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop" id="mve-bg"><div class="modal-dialog">
        <div class="modal-header"><h3>Edit Custom Quote</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="mve-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Quote</label><textarea class="textarea" id="mve-txt" required minlength="5" maxlength="500">${escapeHtml(q.text)}</textarea></div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Author</label><input class="input" id="mve-auth" maxlength="120" value="${escapeHtml(q.author)}"></div>
            <div class="form-group"><label class="form-label">Category</label><select class="select" id="mve-cat">${CATS.filter((c) => c !== 'ALL').map((c) => `<option value="${c}"${q.category === c ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save Changes</button></div>
        </form>
      </div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#mve-bg')?.addEventListener('click', (e) => { if (e.target.id === 'mve-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
      root.querySelector('#mve-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.put(`/api/quotes/${q.id}`, { text: root.querySelector('#mve-txt').value.trim(), author: root.querySelector('#mve-auth').value.trim(), category: root.querySelector('#mve-cat').value });
          showToast('Quote updated!', 'success'); close(); await load();
        } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
      });
    }));
    container.querySelectorAll('[data-qcopy]').forEach((b) => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(`“${b.getAttribute('data-qcopy')}” — ${b.getAttribute('data-qauth')}`); showToast('Copied!', 'success'); } catch {}
    }));
    container.querySelector('#mv-add-btn')?.addEventListener('click', () => {
      const root = document.getElementById('modal-root');
      root.innerHTML = `
        <div class="modal-backdrop" id="mv-bg"><div class="modal-dialog">
          <div class="modal-header"><h3>Add Custom Quote</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
          <form id="mv-form" class="stack" style="gap:12px;">
            <div class="form-group"><label class="form-label">Quote</label><textarea class="textarea" id="mv-txt" required minlength="5" maxlength="500"></textarea></div>
            <div class="form-grid">
              <div class="form-group"><label class="form-label">Author</label><input class="input" id="mv-auth" maxlength="120" placeholder="Me"></div>
              <div class="form-group"><label class="form-label">Category</label><select class="select" id="mv-cat">${CATS.filter((c) => c !== 'ALL').map((c) => `<option value="${c}">${c}</option>`).join('')}</select></div>
            </div>
            <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
          </form>
        </div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#mv-bg')?.addEventListener('click', (e) => { if (e.target.id === 'mv-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
      root.querySelector('#mv-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await api.post('/api/quotes', { text: root.querySelector('#mv-txt').value.trim(), author: root.querySelector('#mv-auth').value.trim(), category: root.querySelector('#mv-cat').value });
        showToast('Custom quote added!', 'success'); close(); await load();
      });
    });
  };
  await load();
}
