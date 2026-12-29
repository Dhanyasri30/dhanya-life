import { api } from '../api.js';
import { state } from '../state.js';
import { PHASE_ROADMAP } from '../config.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, getGreeting, formatLongDate, formatCurrency } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { getTodayIso, classifyRoutineActivities } from '../utils/date-helpers.js';
import { renderAvatarHtml, hydrateAvatarImages } from '../components/avatar.js';

const QUOTE_CATEGORIES = ['Discipline', 'Consistency', 'Education', 'Programming', 'Success', 'Health', 'Finance', 'Personal Development'];

export async function renderDashboard(container) {
  const user = state.user || {};
  const general = state.settings?.general || {};
  const tz = general.timeZone || 'Asia/Kolkata';
  const sym = general.currencySymbol || '₹';
  const code = general.currencyCode || 'INR';
  const today = getTodayIso(tz);

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading your Personal Command Center...</p></div></div>`;

  let overview = null;

  const load = async () => {
    try {
      overview = await api.get(`/api/dashboard/overview?date=${today}`);
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Failed to load dashboard overview.')}</span></div>`;
    }
  };

  const openCustomQuoteModal = () => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="q-modal-bg">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3>Add Custom Quote</h3>
            <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
          </div>
          <form id="cq-form" class="stack" style="gap:12px;">
            <div class="form-group">
              <label class="form-label" for="cq-text">Quote Text</label>
              <textarea class="textarea" id="cq-text" required minlength="5" maxlength="500" placeholder="Write a quote that motivates you..."></textarea>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="cq-author">Author</label>
                <input class="input" id="cq-author" maxlength="120" placeholder="Me">
              </div>
              <div class="form-group">
                <label class="form-label" for="cq-cat">Category</label>
                <select class="select" id="cq-cat">
                  ${QUOTE_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-close>Cancel</button>
              <button type="submit" class="btn btn-primary">Save Quote</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#q-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'q-modal-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    root.querySelector('#cq-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/api/quotes', {
          text: root.querySelector('#cq-text').value.trim(),
          author: root.querySelector('#cq-author').value.trim(),
          category: root.querySelector('#cq-cat').value
        });
        showToast('Custom quote added to your offline library!', 'success');
        close();
      } catch (err) {
        showToast(err.message || 'Could not save quote.', 'error');
      }
    });
  };

  const openHistoryModal = async () => {
    try {
      const history = await api.get('/api/quotes/history');
      const root = document.getElementById('modal-root');
      root.innerHTML = `
        <div class="modal-backdrop" id="qh-modal-bg">
          <div class="modal-dialog" style="max-width:560px;">
            <div class="modal-header">
              <h3>Quote History</h3>
              <button type="button" class="btn-icon" data-close aria-label="Close">${icon('x')}</button>
            </div>
            <div class="kv-list" style="max-height:360px;overflow-y:auto;">
              ${history.length ? history.map((h) => `
                <div class="kv-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
                  <span class="badge badge-neutral font-mono">${escapeHtml(h.quoteDate)} · ${escapeHtml(h.quote.category)}</span>
                  <span style="font-style:italic;">“${escapeHtml(h.quote.text)}”</span>
                  <span class="text-muted" style="font-size:0.78rem;">— ${escapeHtml(h.quote.author)}</span>
                </div>
              `).join('') : '<p class="text-muted">No history yet.</p>'}
            </div>
            <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Close</button></div>
          </div>
        </div>
      `;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#qh-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'qh-modal-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    } catch (err) {
      showToast(err.message || 'Could not load quote history.', 'error');
    }
  };

  const render = () => {
    const greeting = getGreeting(tz);
    const firstName = (user.displayName || 'Friend').split(/\s+/)[0];
    const q = overview.dailyQuote;
    const tSum = overview.taskSummary;
    const targets = overview.targets || {};
    const stats = overview.stats || {};
    const routine = overview.activeRoutine;
    const enabledActs = (routine?.activities || []).filter((a) => a.enabled);
    const { currentId, upcomingId } = classifyRoutineActivities(enabledActs, tz);

    // Show compact slice of up to 5 upcoming/current activities
    let startIdx = 0;
    const anchor = currentId || upcomingId;
    if (anchor) {
      const idx = enabledActs.findIndex((a) => a.id === anchor);
      if (idx > 0) startIdx = idx;
    }
    const compactActs = enabledActs.slice(startIdx, startIdx + 5);

    const phaseCards = PHASE_ROADMAP.map((p) => {
      const cls = p.status === 'complete' ? 'phase-item active-phase' : 'phase-item';
      const badge = p.status === 'complete'
        ? '<span class="badge badge-success">Done</span>'
        : p.status === 'next'
          ? '<span class="badge badge-accent">Next</span>'
          : '<span class="badge badge-neutral">Planned</span>';
      return `<div class="${cls}"><div class="row-between"><strong>Phase ${p.num}: ${escapeHtml(p.title)}</strong>${badge}</div><span>${escapeHtml(p.desc)}</span></div>`;
    }).join('');

    container.innerHTML = `
      <section class="page-view">
        <!-- Welcome Area -->
        <div class="hero-banner">
          <div class="row" style="gap:16px;align-items:center;">
            ${renderAvatarHtml(user, { size: 58, fontSize: '1.25rem' })}
            <div>
              <span class="badge badge-accent">${escapeHtml(formatLongDate(new Date(), tz))}</span>
              <h1>${escapeHtml(greeting)}, ${escapeHtml(firstName)}</h1>
              <p class="hero-meta">${escapeHtml(user.mission2027 || 'Stay consistent today. Track your routine, finish your planned manual tasks, and keep moving toward 2027.')}</p>
            </div>
          </div>
          <div class="row">
            <button type="button" class="btn btn-primary" data-go="my-day">${icon('sun')}<span>Open My Day</span></button>
            <button type="button" class="btn btn-secondary" data-go="tasks">${icon('checkSquare')}<span>Task Manager</span></button>
          </div>
        </div>

        <!-- Daily Motivational Quote -->
        ${q ? `
          <div class="quote-card" style="margin-bottom:var(--space-section);">
            <div class="row-between">
              <span class="badge badge-accent">${icon('sparkles')} Quote of the Day · ${escapeHtml(q.category)}</span>
              <div class="quote-actions">
                <button type="button" class="btn-icon${q.favorite ? ' fav-active' : ''}" id="q-fav-btn" title="${q.favorite ? 'Remove favorite' : 'Favorite quote'}" aria-label="Toggle favorite">${icon('heart')}</button>
                <button type="button" class="btn-icon" id="q-copy-btn" title="Copy quote" aria-label="Copy quote">${icon('copy')}</button>
                <button type="button" class="btn-icon" id="q-history-btn" title="Quote history" aria-label="Quote history">${icon('history')}</button>
                <button type="button" class="btn btn-secondary btn-sm" id="q-add-btn">${icon('plus')}<span>Custom Quote</span></button>
              </div>
            </div>
            <p class="quote-text">“${escapeHtml(q.text)}”</p>
            <div class="quote-meta"><span>— ${escapeHtml(q.author)}</span><span class="text-muted">Consistent all day for ${escapeHtml(today)}</span></div>
          </div>
        ` : ''}

        <!-- Daily Progress Cards (6 compact summaries) -->
        <div class="grid grid-3" style="margin-bottom:var(--space-section);">
          <button type="button" class="stat-card" data-go="tasks" style="text-align:left;cursor:pointer;">
            <div class="stat-card-top"><span class="stat-label">Completed Tasks</span><span class="stat-icon">${icon('checkSquare')}</span></div>
            <div class="stat-value">${tSum.completed} / ${tSum.total}</div>
            <div class="progress-track"><div class="progress-fill" style="width:${tSum.completionPercentage}%;"></div></div>
            <div class="stat-foot">${tSum.completionPercentage}% today</div>
          </button>

          <button type="button" class="stat-card" data-go="java-studio" style="text-align:left;cursor:pointer;">
            <div class="stat-card-top"><span class="stat-label">Java Topics</span><span class="stat-icon">${icon('coffee')}</span></div>
            <div class="stat-value">${stats.javaTopicsCompleted} / ${targets.javaTopicDailyTarget ?? 2}</div>
            <div class="stat-foot">${stats.javaTopicsTotalCompleted ?? 0} completed overall</div>
          </button>

          <button type="button" class="stat-card" data-go="coding-practice" style="text-align:left;cursor:pointer;">
            <div class="stat-card-top"><span class="stat-label">Coding Problems</span><span class="stat-icon">${icon('code')}</span></div>
            <div class="stat-value">${stats.codingProblemsSolved} / ${targets.codingProblemDailyTarget ?? 2}</div>
            <div class="stat-foot">${stats.codingProblemsTotalSolved ?? 0} solved overall</div>
          </button>

          <button type="button" class="stat-card" data-go="water" style="text-align:left;cursor:pointer;">
            <div class="stat-card-top"><span class="stat-label">Water Intake</span><span class="stat-icon">${icon('droplet')}</span></div>
            <div class="stat-value">${stats.waterIntakeMl} / ${targets.waterTargetMl ?? 4000} ml</div>
            <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, Math.round(stats.waterIntakeMl / Math.max(1, targets.waterTargetMl ?? 4000) * 100))}%;"></div></div>
          </button>

          <button type="button" class="stat-card" data-go="health" style="text-align:left;cursor:pointer;">
            <div class="stat-card-top"><span class="stat-label">Exercise Activity</span><span class="stat-icon">${icon('heartPulse')}</span></div>
            <div class="stat-value">${stats.exerciseMinutes} / ${targets.dailyExerciseMinutes ?? 30} min</div>
            <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, Math.round(stats.exerciseMinutes / Math.max(1, targets.dailyExerciseMinutes ?? 30) * 100))}%;"></div></div>
          </button>

          <button type="button" class="stat-card" data-go="savings" style="text-align:left;cursor:pointer;">
            <div class="stat-card-top"><span class="stat-label">Monthly Savings</span><span class="stat-icon">${icon('piggyBank')}</span></div>
            <div class="stat-value">${escapeHtml(formatCurrency(stats.monthlySavings, sym, code))} / ${escapeHtml(formatCurrency(targets.monthlySavingsTarget ?? 500, sym, code))}</div>
            <div class="stat-foot">Yearly total: ${escapeHtml(formatCurrency(stats.yearlySavings ?? 0, sym, code))}</div>
          </button>
        </div>

        <!-- Personal Statistics Row -->
        <div class="grid grid-4" style="margin-bottom:var(--space-section);">
          <div class="card" style="padding:14px 16px;"><div class="stat-label">Current Streak</div><div class="stat-value" style="font-size:1.25rem;">${stats.currentStreak} days</div></div>
          <div class="card" style="padding:14px 16px;"><div class="stat-label">Total Stars</div><div class="stat-value" style="font-size:1.25rem;">${stats.totalStars} ★</div></div>
          <div class="card" style="padding:14px 16px;"><div class="stat-label">XP &amp; Level</div><div class="stat-value" style="font-size:1.25rem;">${stats.xp} XP · ${escapeHtml(stats.level)}</div></div>
          <div class="card" style="padding:14px 16px;"><div class="stat-label">Overall Productivity</div><div class="stat-value" style="font-size:1.25rem;">${tSum.completionPercentage}%</div></div>
        </div>

        <!-- Today's Routine + Task Summary -->
        <div class="grid grid-2" style="margin-bottom:var(--space-section);align-items:start;">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Today’s Routine</h2>
                <p class="card-subtitle">${escapeHtml(routine?.name || 'College Day')} · Upcoming &amp; current blocks</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-go="routine">Manage ${icon('arrowRight')}</button>
            </div>
            <div class="timeline-list">
              ${compactActs.length ? compactActs.map((a) => `
                <div class="timeline-item compact${a.id === currentId ? ' is-current' : ''}">
                  <div class="timeline-time">${escapeHtml(a.timeLabel)}</div>
                  <div class="timeline-content"><strong>${escapeHtml(a.title)}</strong></div>
                  <div>${a.id === currentId ? '<span class="badge badge-accent">Now</span>' : (a.id === upcomingId ? '<span class="badge badge-warning">Next</span>' : '')}</div>
                </div>
              `).join('') : '<p class="text-muted">No upcoming activities.</p>'}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Today’s Task Summary</h2>
                <p class="card-subtitle">Manual tasks only · ${overview.reviewCompleted ? 'Nightly review completed' : 'Nightly review at ' + escapeHtml(state.settings?.rules?.nightlyReviewTime || '21:40')}</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-go="tasks">Open ${icon('arrowRight')}</button>
            </div>
            <div class="kv-list" style="margin-bottom:14px;">
              <div class="kv-row"><span class="kv-key">Total Planned Tasks</span><span class="kv-val">${tSum.total}</span></div>
              <div class="kv-row"><span class="kv-key">Completed</span><span class="kv-val" style="color:var(--status-success);">${tSum.completed}</span></div>
              <div class="kv-row"><span class="kv-key">Pending</span><span class="kv-val" style="color:var(--status-warning);">${tSum.pending}</span></div>
              <div class="kv-row"><span class="kv-key">Not Completed</span><span class="kv-val" style="color:var(--status-danger);">${tSum.notCompleted}</span></div>
              <div class="kv-row"><span class="kv-key">Completion Percentage</span><span class="kv-val">${tSum.completionPercentage}%</span></div>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${tSum.completionPercentage}%;"></div></div>
            <div class="row" style="margin-top:14px;">
              <button type="button" class="btn btn-primary btn-sm" data-go="tasks">${icon('plus')}<span>Plan Tasks</span></button>
              <button type="button" class="btn btn-secondary btn-sm" data-go="theme-settings">${icon('palette')}<span>Theme</span></button>
              <button type="button" class="btn btn-secondary btn-sm" data-go="settings">${icon('settings')}<span>Settings</span></button>
            </div>
          </div>
        </div>

        <!-- Build Roadmap -->
        <div class="card">
          <div class="card-header">
            <div><h2 class="card-title">DHANYA Platform Roadmap</h2><p class="card-subtitle">All 10 Phases Complete · Backend API: ${escapeHtml(state.apiHealth?.status || 'Connected')}${state.apiHealth?.profile ? ` (${escapeHtml(state.apiHealth.profile)})` : ''}</p></div>
          </div>
          <div class="phase-list">${phaseCards}</div>
        </div>
      </section>
    `;

    hydrateAvatarImages(container);
    container.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => navigate(b.getAttribute('data-go'))));
    container.querySelector('#q-fav-btn')?.addEventListener('click', async () => {
      try {
        await api.post(`/api/quotes/${q.id}/favorite`, {});
        await load();
      } catch (err) { showToast(err.message || 'Could not update favorite.', 'error'); }
    });
    container.querySelector('#q-copy-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(`“${q.text}” — ${q.author}`);
        showToast('Quote copied!', 'success');
      } catch { showToast('Copy unavailable.', 'info'); }
    });
    container.querySelector('#q-add-btn')?.addEventListener('click', openCustomQuoteModal);
    container.querySelector('#q-history-btn')?.addEventListener('click', openHistoryModal);
  };

  await load();
}
