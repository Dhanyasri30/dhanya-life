import { api } from '../api.js';
import { state } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

export async function renderLearningRoadmap(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  let data = null;

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Learning Roadmap...</p></div></div>`;

  const load = async () => {
    try {
      data = await api.get(`/api/java/topics?today=${today}`);
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load roadmap.')}</span></div>`;
    }
  };

  const render = () => {
    const s = data.summary;
    const byTrack = new Map();
    for (const t of data.topics) {
      if (!byTrack.has(t.track)) byTrack.set(t.track, []);
      byTrack.get(t.track).push(t);
    }

    const trackHtml = Array.from(byTrack.entries()).map(([track, list]) => {
      const done = list.filter((x) => x.status === 'COMPLETED').length;
      const pct = list.length === 0 ? 0 : Math.round((done / list.length) * 100);
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${escapeHtml(track)}</h2>
              <p class="card-subtitle">${done} / ${list.length} completed (${pct}%)</p>
            </div>
            <span class="badge ${done === list.length ? 'badge-success' : 'badge-accent'}">${pct}%</span>
          </div>
          <div class="progress-track" style="margin-bottom:14px;"><div class="progress-fill" style="width:${pct}%;"></div></div>
          <div class="track-grid">
            ${list.map((t) => `
              <div class="roadmap-node ${t.status === 'COMPLETED' ? 'completed' : (t.status === 'IN_PROGRESS' ? 'in-progress' : '')}">
                <div style="min-width:0;">
                  <div style="font-size:0.86rem;font-weight:600;">${t.sortOrder + 1}. ${escapeHtml(t.title)}</div>
                  <div class="text-muted" style="font-size:0.74rem;">${escapeHtml(t.difficulty)}</div>
                </div>
                <div class="row" style="gap:6px;flex-wrap:nowrap;">
                  <select class="select" data-rm-status="${t.id}" style="width:auto;height:30px;font-size:0.72rem;padding:0 6px;">
                    <option value="NOT_STARTED"${t.status === 'NOT_STARTED' ? ' selected' : ''}>Todo</option>
                    <option value="IN_PROGRESS"${t.status === 'IN_PROGRESS' ? ' selected' : ''}>Learning</option>
                    <option value="COMPLETED"${t.status === 'COMPLETED' ? ' selected' : ''}>Done</option>
                  </select>
                  <div class="item-actions">
                    <button type="button" class="btn-icon" style="width:26px;height:26px;" data-rm-edit="${t.id}" title="Edit topic">${icon('edit')}</button>
                    <button type="button" class="btn-icon btn-icon-danger" style="width:26px;height:26px;" data-rm-del="${t.id}" title="Delete topic">${icon('trash')}</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Learning Roadmap</h1>
            <p>Your structured 30-stage Java journey from fundamentals to Spring Boot projects.</p>
          </div>
          <div class="row">
            <button type="button" class="btn btn-secondary" data-go="coding-practice">${icon('code')}<span>Coding Practice</span></button>
            <button type="button" class="btn btn-primary" data-go="java-studio">${icon('coffee')}<span>Open Java Studio</span></button>
          </div>
        </div>

        <div class="card" style="margin-bottom:18px;">
          <div class="row-between" style="margin-bottom:8px;">
            <strong>Overall Roadmap Completion</strong>
            <span class="badge badge-accent">${s.completed} / ${s.total} topics (${s.completionPercentage}%)</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${s.completionPercentage}%;"></div></div>
        </div>

        <div class="stack">${trackHtml}</div>
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => navigate(b.getAttribute('data-go'))));
    container.querySelectorAll('[data-rm-status]').forEach((sel) => sel.addEventListener('change', async () => {
      try {
        await api.patch(`/api/java/topics/${sel.getAttribute('data-rm-status')}/status`, {
          status: sel.value,
          dateLearned: sel.value === 'COMPLETED' ? today : null
        });
        showToast('Roadmap updated!', 'success', 1800);
        await load();
      } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
    }));
    container.querySelectorAll('[data-rm-edit]').forEach((b) => b.addEventListener('click', () => {
      const t = data.topics.find((x) => x.id === b.getAttribute('data-rm-edit'));
      if (!t) return;
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop" id="rme-bg"><div class="modal-dialog"><div class="modal-header"><h3>Edit Roadmap Topic</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="rme-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Title</label><input class="input" id="rme-title" required maxlength="160" value="${escapeHtml(t.title)}"></div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Track</label><input class="input" id="rme-track" maxlength="60" value="${escapeHtml(t.track)}"></div>
            <div class="form-group"><label class="form-label">Difficulty</label><select class="select" id="rme-diff">${['BEGINNER','INTERMEDIATE','ADVANCED'].map((d) => `<option value="${d}"${t.difficulty === d ? ' selected' : ''}>${d}</option>`).join('')}</select></div>
          </div>
          <div class="form-group"><label class="form-label">Notes</label><textarea class="textarea" id="rme-notes" maxlength="3000">${escapeHtml(t.notes || '')}</textarea></div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form></div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#rme-bg')?.addEventListener('click', (e) => { if (e.target.id === 'rme-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
      root.querySelector('#rme-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.put(`/api/java/topics/${t.id}`, {
            title: root.querySelector('#rme-title').value.trim(),
            track: root.querySelector('#rme-track').value.trim() || t.track,
            difficulty: root.querySelector('#rme-diff').value,
            status: t.status,
            explanation: t.explanation || '',
            keyConcepts: t.keyConcepts || '',
            syntax: t.syntax || '',
            codeExamples: t.codeExamples || '',
            notes: root.querySelector('#rme-notes').value.trim(),
            resources: t.resources || ''
          });
          showToast('Roadmap entry updated!', 'success'); close(); await load();
        } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
      });
    }));
    container.querySelectorAll('[data-rm-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Roadmap Entry', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/java/topics/${b.getAttribute('data-rm-del')}`);
        showToast('Roadmap entry moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  await load();
}
