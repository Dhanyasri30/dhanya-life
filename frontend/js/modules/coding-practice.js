import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

export async function renderCodingPractice(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  const dailyTarget = state.settings?.targets?.codingProblemDailyTarget ?? 2;

  let data = null;
  let search = '';
  let platformFilter = 'ALL';
  let diffFilter = 'ALL';
  let solvedFilter = 'ALL';

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Coding Practice tracker...</p></div></div>`;

  const load = async () => {
    try {
      data = await api.get(`/api/coding/problems?today=${today}`);
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load problems.')}</span></div>`;
    }
  };

  const openModal = (html, onBind) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="c-modal-bg"><div class="modal-dialog" style="max-width:580px;max-height:90vh;overflow-y:auto;">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#c-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'c-modal-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    onBind(root, close);
  };

  const openProblemModal = (existing = null) => {
    openModal(`
      <div class="modal-header">
        <h3>${existing ? 'Edit Coding Problem' : 'Log Coding Problem'}</h3>
        <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
      </div>
      <form id="prob-form" class="stack" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="cp-title">Problem Title</label>
          <input class="input" id="cp-title" required maxlength="200" value="${escapeHtml(existing?.title || '')}" placeholder="e.g., Two Sum">
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="cp-plat">Platform</label>
            <select class="select" id="cp-plat">
              <option value="LEETCODE"${(existing?.platform || 'LEETCODE') === 'LEETCODE' ? ' selected' : ''}>LeetCode</option>
              <option value="HACKERRANK"${existing?.platform === 'HACKERRANK' ? ' selected' : ''}>HackerRank</option>
              <option value="CUSTOM"${existing?.platform === 'CUSTOM' ? ' selected' : ''}>Custom Platform</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-cplat">Custom Platform Name</label>
            <input class="input" id="cp-cplat" maxlength="60" value="${escapeHtml(existing?.customPlatform || '')}" placeholder="Codeforces, GFG, etc.">
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-topic">Topic</label>
            <input class="input" id="cp-topic" required maxlength="100" value="${escapeHtml(existing?.topic || 'Arrays')}" placeholder="Arrays, Strings, HashMap...">
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-diff">Difficulty</label>
            <select class="select" id="cp-diff">
              ${['EASY', 'MEDIUM', 'HARD'].map((d) => `<option value="${d}"${(existing?.difficulty || 'EASY') === d ? ' selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="cp-date">Attempt Date</label>
            <input class="input" id="cp-date" type="date" required value="${escapeHtml(existing?.attemptDate || today)}">
          </div>
          <div class="form-group" style="justify-content:flex-end;">
            <label class="row" style="font-size:0.88rem;cursor:pointer;margin-top:22px;">
              <input type="checkbox" id="cp-solved" ${existing?.solved ? 'checked' : ''}> Mark Solved (Manual)
            </label>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="cp-purl">Problem URL (optional)</label>
          <input class="input" id="cp-purl" type="url" maxlength="500" value="${escapeHtml(existing?.problemUrl || '')}" placeholder="https://leetcode.com/problems/...">
        </div>
        <div class="form-group">
          <label class="form-label" for="cp-surl">Solution URL (optional)</label>
          <input class="input" id="cp-surl" type="url" maxlength="500" value="${escapeHtml(existing?.solutionUrl || '')}" placeholder="https://github.com/...">
        </div>
        <div class="form-group">
          <label class="form-label" for="cp-notes">Notes / Approach</label>
          <textarea class="textarea" id="cp-notes" maxlength="3000" placeholder="Time/space complexity, key insight...">${escapeHtml(existing?.notes || '')}</textarea>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Save Problem' : 'Add Problem'}</button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelector('#prob-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const solved = root.querySelector('#cp-solved').checked;
        const attemptDate = root.querySelector('#cp-date').value;
        const payload = {
          title: root.querySelector('#cp-title').value.trim(),
          platform: root.querySelector('#cp-plat').value,
          customPlatform: root.querySelector('#cp-cplat').value.trim(),
          topic: root.querySelector('#cp-topic').value.trim(),
          difficulty: root.querySelector('#cp-diff').value,
          problemUrl: root.querySelector('#cp-purl').value.trim(),
          solutionUrl: root.querySelector('#cp-surl').value.trim(),
          attemptDate,
          solved,
          solvedDate: solved ? (existing?.solvedDate || attemptDate) : null,
          notes: root.querySelector('#cp-notes').value.trim()
        };
        try {
          if (existing) {
            await api.put(`/api/coding/problems/${existing.id}`, payload);
            showToast('Problem updated!', 'success');
          } else {
            await api.post('/api/coding/problems', payload);
            showToast('Problem logged!', 'success');
          }
          close();
          await load();
        } catch (err) {
          showToast(err.message || 'Could not save problem.', 'error');
        }
      });
    });
  };

  const openAttemptsModal = async (problem) => {
    try {
      const attempts = await api.get(`/api/coding/problems/${problem.id}/attempts`);
      const renderModal = (root, close, list) => {
        root.innerHTML = `
          <div class="modal-backdrop" id="c-modal-bg">
            <div class="modal-dialog" style="max-width:540px;">
              <div class="modal-header">
                <div><h3>Attempt History</h3><p class="card-subtitle">${escapeHtml(problem.title)}</p></div>
                <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
              </div>
              <form id="att-form" class="stack" style="gap:10px;margin-bottom:16px;padding:12px;border-radius:10px;background:var(--bg-input);border:1px solid var(--border-subtle);">
                <div class="form-grid">
                  <input class="input" id="at-date" type="date" required value="${today}">
                  <select class="select" id="at-out">
                    <option value="ATTEMPTED">ATTEMPTED</option>
                    <option value="NEED_REVIEW">NEED REVIEW</option>
                    <option value="SOLVED">SOLVED</option>
                  </select>
                </div>
                <div class="row">
                  <input class="input" id="at-min" type="number" min="1" max="600" placeholder="Minutes" style="width:110px;">
                  <input class="input" id="at-notes" maxlength="1000" placeholder="Notes..." style="flex:1;">
                  <button type="submit" class="btn btn-primary btn-sm">Log</button>
                </div>
              </form>
              <div class="kv-list" style="max-height:260px;overflow-y:auto;">
                ${list.map((a) => `
                  <div class="kv-row" style="align-items:flex-start;">
                    <div>
                      <div class="row" style="gap:6px;"><span class="badge ${a.outcome === 'SOLVED' ? 'badge-success' : 'badge-warning'}">${escapeHtml(a.outcome)}</span><span class="font-mono text-muted" style="font-size:0.78rem;">${escapeHtml(a.attemptDate)}</span>${a.durationMinutes ? `<span class="text-muted" style="font-size:0.78rem;">${a.durationMinutes}m</span>` : ''}</div>
                      <div class="text-secondary" style="font-size:0.8rem;margin-top:3px;">${escapeHtml(a.notes || '—')}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
              <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Close</button></div>
            </div>
          </div>
        `;
        root.querySelector('#c-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'c-modal-bg') close(); });
        root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
        root.querySelector('#att-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const mins = root.querySelector('#at-min').value;
          try {
            await api.post(`/api/coding/problems/${problem.id}/attempts`, {
              attemptDate: root.querySelector('#at-date').value,
              outcome: root.querySelector('#at-out').value,
              durationMinutes: mins ? Number(mins) : null,
              notes: root.querySelector('#at-notes').value.trim()
            });
            const updated = await api.get(`/api/coding/problems/${problem.id}/attempts`);
            renderModal(root, close, updated);
            await load();
          } catch (err) { showToast(err.message || 'Could not log attempt.', 'error'); }
        });
      };
      const root = document.getElementById('modal-root');
      renderModal(root, () => { root.innerHTML = ''; }, attempts);
    } catch (err) {
      showToast(err.message || 'Could not load attempts.', 'error');
    }
  };

  const render = () => {
    const st = data.stats;
    const todayPct = Math.min(100, Math.round((st.solvedToday / Math.max(1, dailyTarget)) * 100));

    const filtered = data.problems.filter((p) => {
      if (platformFilter !== 'ALL' && p.platform !== platformFilter) return false;
      if (diffFilter !== 'ALL' && p.difficulty !== diffFilter) return false;
      if (solvedFilter === 'SOLVED' && !p.solved) return false;
      if (solvedFilter === 'UNSOLVED' && p.solved) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return p.title.toLowerCase().includes(q) || p.topic.toLowerCase().includes(q);
      }
      return true;
    });

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Coding Practice</h1>
            <p>Track LeetCode, HackerRank &amp; custom problems with attempt history and topic/difficulty stats.</p>
          </div>
          <button type="button" class="btn btn-primary" id="add-prob-btn">${icon('plus')}<span>Log Problem</span></button>
        </div>

        <div class="grid grid-4" style="margin-bottom:18px;">
          <article class="stat-card">
            <div class="stat-label">Solved Today</div>
            <div class="stat-value">${st.solvedToday} / ${dailyTarget}</div>
            <div class="progress-track"><div class="progress-fill" style="width:${todayPct}%;"></div></div>
          </article>
          <article class="stat-card"><div class="stat-label">Total Solved</div><div class="stat-value" style="color:var(--status-success);">${st.solvedProblems} / ${st.totalProblems}</div><div class="stat-foot">Real logged records</div></article>
          <article class="stat-card"><div class="stat-label">Easy / Medium / Hard</div><div class="stat-value" style="font-size:1.25rem;">${st.byDifficultySolved.EASY || 0} / ${st.byDifficultySolved.MEDIUM || 0} / ${st.byDifficultySolved.HARD || 0}</div><div class="stat-foot">Solved counts</div></article>
          <article class="stat-card"><div class="stat-label">Topics Practiced</div><div class="stat-value">${st.byTopic.length}</div><div class="stat-foot">${st.byPlatform.length} platform(s)</div></article>
        </div>

        <!-- Topic-wise & Difficulty-wise Analytics -->
        <div class="grid grid-2" style="margin-bottom:18px;">
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Difficulty Breakdown</h2>
            ${['EASY', 'MEDIUM', 'HARD'].map((d) => {
              const tot = st.byDifficultyTotal[d] || 0;
              const sol = st.byDifficultySolved[d] || 0;
              const pct = tot === 0 ? 0 : Math.round((sol / tot) * 100);
              return `
                <div class="stat-bar-row">
                  <div class="row-between" style="font-size:0.82rem;"><span class="badge diff-${d}">${d}</span><span>${sol} / ${tot} solved (${pct}%)</span></div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Topic-wise Progress</h2>
            ${st.byTopic.length ? st.byTopic.slice(0, 6).map((b) => {
              const pct = b.total === 0 ? 0 : Math.round((b.solved / b.total) * 100);
              return `
                <div class="stat-bar-row">
                  <div class="row-between" style="font-size:0.82rem;"><strong>${escapeHtml(b.label)}</strong><span>${b.solved} / ${b.total}</span></div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
                </div>
              `;
            }).join('') : '<p class="text-muted" style="font-size:0.86rem;">Log your first coding problem to see topic-wise progress.</p>'}
          </div>
        </div>

        <div class="card">
          <div class="toolbar">
            <div class="search-box">${icon('search')}<input class="input" id="cp-search" placeholder="Search problems or topics..." value="${escapeHtml(search)}"></div>
            <select class="select" id="cp-fplat" style="width:auto;">
              <option value="ALL">All Platforms</option>
              <option value="LEETCODE"${platformFilter === 'LEETCODE' ? ' selected' : ''}>LeetCode</option>
              <option value="HACKERRANK"${platformFilter === 'HACKERRANK' ? ' selected' : ''}>HackerRank</option>
              <option value="CUSTOM"${platformFilter === 'CUSTOM' ? ' selected' : ''}>Custom</option>
            </select>
            <select class="select" id="cp-fdiff" style="width:auto;">
              <option value="ALL">All Difficulties</option>
              ${['EASY', 'MEDIUM', 'HARD'].map((d) => `<option value="${d}"${diffFilter === d ? ' selected' : ''}>${d}</option>`).join('')}
            </select>
            <select class="select" id="cp-fsol" style="width:auto;">
              <option value="ALL">All</option>
              <option value="SOLVED"${solvedFilter === 'SOLVED' ? ' selected' : ''}>Solved</option>
              <option value="UNSOLVED"${solvedFilter === 'UNSOLVED' ? ' selected' : ''}>Unsolved</option>
            </select>
          </div>

          <div class="task-list">
            ${filtered.length ? filtered.map((p) => {
              const plat = p.platform === 'CUSTOM' && p.customPlatform ? p.customPlatform : p.platform;
              return `
                <article class="task-item status-${p.solved ? 'COMPLETED' : 'PENDING'}">
                  <div class="task-main">
                    <div class="task-title">${escapeHtml(p.title)}</div>
                    ${p.notes ? `<div class="task-desc">${escapeHtml(p.notes)}</div>` : ''}
                    <div class="task-meta">
                      <span class="badge diff-${escapeHtml(p.difficulty)}">${escapeHtml(p.difficulty)}</span>
                      <span class="badge badge-neutral">${escapeHtml(plat)}</span>
                      <span class="badge badge-accent">${escapeHtml(p.topic)}</span>
                      <span class="font-mono text-muted">${escapeHtml(p.attemptDate)}</span>
                      <span>${p.attemptCount} attempt(s)</span>
                      ${p.problemUrl ? `<a href="${escapeHtml(p.problemUrl)}" target="_blank" rel="noopener noreferrer">Problem ↗</a>` : ''}
                      ${p.solutionUrl ? `<a href="${escapeHtml(p.solutionUrl)}" target="_blank" rel="noopener noreferrer">Solution ↗</a>` : ''}
                    </div>
                  </div>
                  <div class="row" style="gap:4px;">
                    <button type="button" class="btn ${p.solved ? 'btn-secondary' : 'btn-primary'} btn-sm" data-toggle-sol="${p.id}" data-sol-next="${!p.solved}">
                      ${p.solved ? `${icon('checkCircle')}<span>Solved</span>` : 'Mark Solved'}
                    </button>
                    <button type="button" class="btn-icon" data-attempts="${p.id}" title="Attempt history">${icon('history')}</button>
                    <button type="button" class="btn-icon" data-edit-cp="${p.id}" title="Edit">${icon('edit')}</button>
                    <button type="button" class="btn-icon" data-del-cp="${p.id}" title="Delete">${icon('trash')}</button>
                  </div>
                </article>
              `;
            }).join('') : `
              <div class="empty-state">
                ${icon('code')}
                <strong>No coding problems logged yet</strong>
                <p>Click "Log Problem" to track your daily 8:30–9:10 PM coding practice.</p>
              </div>
            `}
          </div>
        </div>
      </section>
    `;

    container.querySelector('#add-prob-btn')?.addEventListener('click', () => openProblemModal(null));
    container.querySelector('#cp-search')?.addEventListener('input', (e) => { search = e.target.value; render(); container.querySelector('#cp-search')?.focus(); });
    container.querySelector('#cp-fplat')?.addEventListener('change', (e) => { platformFilter = e.target.value; render(); });
    container.querySelector('#cp-fdiff')?.addEventListener('change', (e) => { diffFilter = e.target.value; render(); });
    container.querySelector('#cp-fsol')?.addEventListener('change', (e) => { solvedFilter = e.target.value; render(); });

    container.querySelectorAll('[data-toggle-sol]').forEach((b) => b.addEventListener('click', async () => {
      const next = b.getAttribute('data-sol-next') === 'true';
      try {
        await api.patch(`/api/coding/problems/${b.getAttribute('data-toggle-sol')}/solve`, { solved: next, solvedDate: next ? today : null });
        await load();
      } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
    }));
    container.querySelectorAll('[data-attempts]').forEach((b) => b.addEventListener('click', () => {
      const p = data.problems.find((x) => x.id === b.getAttribute('data-attempts'));
      if (p) openAttemptsModal(p);
    }));
    container.querySelectorAll('[data-edit-cp]').forEach((b) => b.addEventListener('click', () => {
      const p = data.problems.find((x) => x.id === b.getAttribute('data-edit-cp'));
      if (p) openProblemModal(p);
    }));
    container.querySelectorAll('[data-del-cp]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Coding Problem', message: 'Are you sure you want to delete this item?', detail: 'Associated attempt history will also be removed.' }))) return;
      try {
        await api.delete(`/api/coding/problems/${b.getAttribute('data-del-cp')}`);
        showToast('Problem moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  await load();
}
