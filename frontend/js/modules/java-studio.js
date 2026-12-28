import { api } from '../api.js';
import { state } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

export async function renderJavaStudio(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  const dailyTarget = state.settings?.targets?.javaTopicDailyTarget ?? 2;

  let activeTab = 'topics'; // topics | sessions
  let data = null;
  let sessions = [];
  let search = '';
  let statusFilter = 'ALL';
  let diffFilter = 'ALL';
  let trackFilter = 'ALL';
  let expandedId = null;

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Java Learning Studio...</p></div></div>`;

  const load = async () => {
    try {
      const [topicRes, sessRes] = await Promise.all([
        api.get(`/api/java/topics?today=${today}`),
        api.get('/api/java/sessions')
      ]);
      data = topicRes;
      sessions = sessRes;
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load Java Studio.')}</span></div>`;
    }
  };

  const openModal = (html, onBind) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="j-modal-bg"><div class="modal-dialog" style="max-width:640px;max-height:90vh;overflow-y:auto;">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#j-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'j-modal-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    onBind(root, close);
  };

  const openTopicModal = (existing = null) => {
    openModal(`
      <div class="modal-header">
        <h3>${existing ? 'Edit Java Topic' : 'Add Java Topic'}</h3>
        <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
      </div>
      <form id="topic-form" class="stack" style="gap:12px;">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="tp-title">Title</label>
            <input class="input" id="tp-title" required maxlength="160" value="${escapeHtml(existing?.title || '')}" placeholder="e.g., Records & Sealed Classes">
          </div>
          <div class="form-group">
            <label class="form-label" for="tp-track">Track</label>
            <input class="input" id="tp-track" maxlength="60" value="${escapeHtml(existing?.track || 'Custom')}" placeholder="Core Java / OOP / Advanced Java">
          </div>
          <div class="form-group">
            <label class="form-label" for="tp-diff">Difficulty</label>
            <select class="select" id="tp-diff">
              ${['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((d) => `<option value="${d}"${(existing?.difficulty || 'BEGINNER') === d ? ' selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tp-status">Completion Status</label>
            <select class="select" id="tp-status">
              ${['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'].map((s) => `<option value="${s}"${(existing?.status || 'NOT_STARTED') === s ? ' selected' : ''}>${s.replace('_', ' ')}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="tp-date">Date Learned (optional)</label>
          <input class="input" id="tp-date" type="date" value="${escapeHtml(existing?.dateLearned || '')}">
        </div>
        <div class="form-group">
          <label class="form-label" for="tp-exp">Explanation</label>
          <textarea class="textarea" id="tp-exp" maxlength="4000">${escapeHtml(existing?.explanation || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="tp-concepts">Key Concepts</label>
          <input class="input" id="tp-concepts" maxlength="2000" value="${escapeHtml(existing?.keyConcepts || '')}" placeholder="Comma-separated key concepts">
        </div>
        <div class="form-group">
          <label class="form-label" for="tp-syntax">Syntax</label>
          <textarea class="textarea font-mono" id="tp-syntax" maxlength="2000" style="font-size:0.82rem;">${escapeHtml(existing?.syntax || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="tp-code">Code Examples</label>
          <textarea class="textarea font-mono" id="tp-code" maxlength="4000" style="font-size:0.82rem;">${escapeHtml(existing?.codeExamples || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="tp-notes">Personal Notes</label>
          <textarea class="textarea" id="tp-notes" maxlength="3000">${escapeHtml(existing?.notes || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="tp-res">Learning Resources / Links</label>
          <input class="input" id="tp-res" maxlength="1500" value="${escapeHtml(existing?.resources || '')}" placeholder="Docs URL, video title, book chapter...">
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Save Topic' : 'Create Topic'}</button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelector('#topic-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          title: root.querySelector('#tp-title').value.trim(),
          track: root.querySelector('#tp-track').value.trim(),
          difficulty: root.querySelector('#tp-diff').value,
          status: root.querySelector('#tp-status').value,
          dateLearned: root.querySelector('#tp-date').value || null,
          explanation: root.querySelector('#tp-exp').value.trim(),
          keyConcepts: root.querySelector('#tp-concepts').value.trim(),
          syntax: root.querySelector('#tp-syntax').value,
          codeExamples: root.querySelector('#tp-code').value,
          notes: root.querySelector('#tp-notes').value.trim(),
          resources: root.querySelector('#tp-res').value.trim()
        };
        try {
          if (existing) {
            await api.put(`/api/java/topics/${existing.id}`, payload);
            showToast('Topic updated!', 'success');
          } else {
            await api.post('/api/java/topics', payload);
            showToast('Topic added to your roadmap!', 'success');
          }
          close();
          await load();
        } catch (err) {
          showToast(err.message || 'Could not save topic.', 'error');
        }
      });
    });
  };

  const openSessionModal = () => {
    const topics = data?.topics || [];
    openModal(`
      <div class="modal-header">
        <h3>Log Java Study Session</h3>
        <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
      </div>
      <form id="sess-form" class="stack" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="ss-topic">Topic (optional)</label>
          <select class="select" id="ss-topic">
            <option value="">General Java</option>
            ${topics.map((t) => `<option value="${t.id}">${escapeHtml(t.title)}</option>`).join('')}
          </select>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="ss-date">Date</label>
            <input class="input" id="ss-date" type="date" required value="${today}">
          </div>
          <div class="form-group">
            <label class="form-label" for="ss-min">Duration (minutes)</label>
            <input class="input" id="ss-min" type="number" min="1" max="720" required value="50">
          </div>
          <div class="form-group full">
            <label class="form-label" for="ss-type">Session Type</label>
            <select class="select" id="ss-type">
              <option value="STUDY">STUDY (New Topic)</option>
              <option value="PRACTICE">PRACTICE</option>
              <option value="PROJECT">PROJECT</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="ss-notes">Session Notes</label>
          <textarea class="textarea" id="ss-notes" maxlength="1000" placeholder="Key takeaways..."></textarea>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">Log Session</button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelector('#sess-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.post('/api/java/sessions', {
            topicId: root.querySelector('#ss-topic').value || null,
            sessionDate: root.querySelector('#ss-date').value,
            durationMinutes: Number(root.querySelector('#ss-min').value),
            sessionType: root.querySelector('#ss-type').value,
            notes: root.querySelector('#ss-notes').value.trim()
          });
          showToast('Study session logged!', 'success');
          close();
          await load();
        } catch (err) {
          showToast(err.message || 'Could not log session.', 'error');
        }
      });
    });
  };

  const render = () => {
    const s = data.summary;
    const topics = data.topics;
    const tracks = [...new Set(topics.map((t) => t.track))];
    const filtered = topics.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (diffFilter !== 'ALL' && t.difficulty !== diffFilter) return false;
      if (trackFilter !== 'ALL' && t.track !== trackFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return t.title.toLowerCase().includes(q) || t.explanation.toLowerCase().includes(q) || t.keyConcepts.toLowerCase().includes(q);
      }
      return true;
    });

    const todayPct = Math.min(100, Math.round((s.completedToday / Math.max(1, dailyTarget)) * 100));

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Java Learning Studio</h1>
            <p>Editable 30-topic Java roadmap · Daily target: ${dailyTarget} topics/day · Manual completion only.</p>
          </div>
          <div class="row">
            <button type="button" class="btn btn-secondary" data-go="learning-roadmap">${icon('map')}<span>Roadmap View</span></button>
            <button type="button" class="btn btn-secondary" id="log-session-btn">${icon('clock')}<span>Log Session</span></button>
            <button type="button" class="btn btn-primary" id="add-topic-btn">${icon('plus')}<span>Add Topic</span></button>
          </div>
        </div>

        <div class="grid grid-3" style="margin-bottom:18px;">
          <article class="stat-card">
            <div class="stat-label">Today’s Topics</div>
            <div class="stat-value">${s.completedToday} / ${dailyTarget}</div>
            <div class="progress-track"><div class="progress-fill" style="width:${todayPct}%;"></div></div>
          </article>
          <article class="stat-card">
            <div class="stat-label">Completed Overall</div>
            <div class="stat-value" style="color:var(--status-success);">${s.completed} / ${s.total}</div>
            <div class="stat-foot">${s.completionPercentage}% of roadmap</div>
          </article>
          <article class="stat-card">
            <div class="stat-label">In Progress</div>
            <div class="stat-value" style="color:var(--accent);">${s.inProgress}</div>
            <div class="stat-foot">${s.notStarted} not started · ${sessions.length} study sessions</div>
          </article>
        </div>

        <div class="row-between" style="margin-bottom:16px;">
          <div class="tabs">
            <button type="button" class="tab-btn${activeTab === 'topics' ? ' active' : ''}" data-tab="topics">Topics (${s.total})</button>
            <button type="button" class="tab-btn${activeTab === 'sessions' ? ' active' : ''}" data-tab="sessions">Study Sessions (${sessions.length})</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-go="coding-practice">${icon('code')}<span>Coding Practice</span></button>
        </div>

        ${activeTab === 'topics' ? `
          <div class="card">
            <div class="toolbar">
              <div class="search-box">${icon('search')}<input class="input" id="j-search" placeholder="Search Java topics..." value="${escapeHtml(search)}"></div>
              <select class="select" id="j-track" style="width:auto;">
                <option value="ALL">All Tracks</option>
                ${tracks.map((tr) => `<option value="${escapeHtml(tr)}"${trackFilter === tr ? ' selected' : ''}>${escapeHtml(tr)}</option>`).join('')}
              </select>
              <select class="select" id="j-diff" style="width:auto;">
                <option value="ALL">All Levels</option>
                ${['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((d) => `<option value="${d}"${diffFilter === d ? ' selected' : ''}>${d}</option>`).join('')}
              </select>
              <select class="select" id="j-status" style="width:auto;">
                <option value="ALL">All Statuses</option>
                <option value="NOT_STARTED"${statusFilter === 'NOT_STARTED' ? ' selected' : ''}>Not Started</option>
                <option value="IN_PROGRESS"${statusFilter === 'IN_PROGRESS' ? ' selected' : ''}>In Progress</option>
                <option value="COMPLETED"${statusFilter === 'COMPLETED' ? ' selected' : ''}>Completed</option>
              </select>
            </div>

            <div class="stack" style="gap:10px;">
              ${filtered.length ? filtered.map((t) => {
                const isOpen = expandedId === t.id;
                return `
                  <article class="topic-card status-${escapeHtml(t.status)}">
                    <div class="row-between" style="align-items:flex-start;">
                      <div style="flex:1;min-width:0;">
                        <div class="row" style="gap:8px;margin-bottom:4px;">
                          <span class="font-mono text-muted" style="font-size:0.76rem;">#${t.sortOrder + 1}</span>
                          <strong style="font-size:0.96rem;">${escapeHtml(t.title)}</strong>
                          <span class="badge diff-${escapeHtml(t.difficulty)}">${escapeHtml(t.difficulty)}</span>
                          <span class="badge badge-neutral">${escapeHtml(t.track)}</span>
                          ${t.dateLearned ? `<span class="badge badge-success">Learned ${escapeHtml(t.dateLearned)}</span>` : ''}
                        </div>
                        <p class="text-secondary" style="font-size:0.84rem;">${escapeHtml(t.explanation)}</p>
                      </div>
                      <div class="item-actions" style="gap:6px;">
                        <select class="select" data-tp-status="${t.id}" style="width:auto;height:32px;font-size:0.78rem;padding:0 8px;">
                          <option value="NOT_STARTED"${t.status === 'NOT_STARTED' ? ' selected' : ''}>Not Started</option>
                          <option value="IN_PROGRESS"${t.status === 'IN_PROGRESS' ? ' selected' : ''}>In Progress</option>
                          <option value="COMPLETED"${t.status === 'COMPLETED' ? ' selected' : ''}>Completed</option>
                        </select>
                        <button type="button" class="btn-icon" data-expand="${t.id}" title="${isOpen ? 'Collapse details' : 'View syntax, code & notes'}">${icon(isOpen ? 'arrowUp' : 'chevronDown')}</button>
                        <button type="button" class="btn-icon" data-edit-tp="${t.id}" title="Edit topic">${icon('edit')}</button>
                        <button type="button" class="btn-icon btn-icon-danger" data-del-tp="${t.id}" title="Delete topic">${icon('trash')}</button>
                      </div>
                    </div>

                    ${isOpen ? `
                      <div class="divider" style="margin:6px 0;"></div>
                      <div class="stack" style="gap:10px;font-size:0.84rem;">
                        ${t.keyConcepts ? `<div><strong class="text-muted">Key Concepts:</strong> ${escapeHtml(t.keyConcepts)}</div>` : ''}
                        ${t.syntax ? `<div><strong class="text-muted">Syntax</strong><pre class="code-box">${escapeHtml(t.syntax)}</pre></div>` : ''}
                        ${t.codeExamples ? `<div><strong class="text-muted">Code Examples</strong><pre class="code-box">${escapeHtml(t.codeExamples)}</pre></div>` : ''}
                        ${t.notes ? `<div><strong class="text-muted">Notes:</strong> ${escapeHtml(t.notes)}</div>` : ''}
                        ${t.resources ? `<div><strong class="text-muted">Resources:</strong> ${escapeHtml(t.resources)}</div>` : ''}
                      </div>
                    ` : ''}
                  </article>
                `;
              }).join('') : `<div class="empty-state">${icon('coffee')}<strong>No topics match your filters</strong></div>`}
            </div>
          </div>
        ` : `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">Study Sessions</h2><p class="card-subtitle">Track time spent learning, practicing, and building Java projects</p></div>
              <button type="button" class="btn btn-primary btn-sm" id="add-sess-inline">${icon('plus')}<span>Log Session</span></button>
            </div>
            ${sessions.length ? `
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Date</th><th>Type</th><th>Topic</th><th>Duration</th><th>Notes</th><th></th></tr></thead>
                  <tbody>
                    ${sessions.map((ss) => `
                      <tr>
                        <td class="font-mono">${escapeHtml(ss.sessionDate)}</td>
                        <td><span class="badge badge-accent">${escapeHtml(ss.sessionType)}</span></td>
                        <td>${escapeHtml(ss.topicTitle)}</td>
                        <td>${ss.durationMinutes} min</td>
                        <td style="white-space:normal;max-width:260px;">${escapeHtml(ss.notes || '—')}</td>
                        <td><button type="button" class="btn-icon" data-del-sess="${ss.id}" title="Delete session">${icon('trash')}</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : `<div class="empty-state">${icon('clock')}<strong>No study sessions logged yet</strong><p>Log your evening 7:30–8:20 PM Java session here.</p></div>`}
          </div>
        `}
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => navigate(b.getAttribute('data-go'))));
    container.querySelector('#add-topic-btn')?.addEventListener('click', () => openTopicModal(null));
    container.querySelector('#log-session-btn')?.addEventListener('click', openSessionModal);
    container.querySelector('#add-sess-inline')?.addEventListener('click', openSessionModal);
    container.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { activeTab = b.getAttribute('data-tab'); render(); }));

    container.querySelector('#j-search')?.addEventListener('input', (e) => { search = e.target.value; render(); container.querySelector('#j-search')?.focus(); });
    container.querySelector('#j-track')?.addEventListener('change', (e) => { trackFilter = e.target.value; render(); });
    container.querySelector('#j-diff')?.addEventListener('change', (e) => { diffFilter = e.target.value; render(); });
    container.querySelector('#j-status')?.addEventListener('change', (e) => { statusFilter = e.target.value; render(); });

    container.querySelectorAll('[data-expand]').forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-expand');
      expandedId = expandedId === id ? null : id;
      render();
    }));

    container.querySelectorAll('[data-tp-status]').forEach((sel) => sel.addEventListener('change', async () => {
      try {
        await api.patch(`/api/java/topics/${sel.getAttribute('data-tp-status')}/status`, {
          status: sel.value,
          dateLearned: sel.value === 'COMPLETED' ? today : null
        });
        showToast('Topic status updated!', 'success', 2000);
        await load();
      } catch (err) { showToast(err.message || 'Status update failed.', 'error'); }
    }));

    container.querySelectorAll('[data-edit-tp]').forEach((b) => b.addEventListener('click', () => {
      const t = topics.find((x) => x.id === b.getAttribute('data-edit-tp'));
      if (t) openTopicModal(t);
    }));

    container.querySelectorAll('[data-del-tp]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Java Topic', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/java/topics/${b.getAttribute('data-del-tp')}`);
        showToast('Topic moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));

    container.querySelectorAll('[data-del-sess]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Learning Session', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/java/sessions/${b.getAttribute('data-del-sess')}`);
        showToast('Session removed.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  await load();
}
