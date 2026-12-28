import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { getTodayIso } from '../utils/date-helpers.js';

export async function renderStreaks(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Calculating real streaks...</p></div></div>`;

  try {
    const d = await api.get(`/api/streaks?today=${today}`);
    const cellColor = (cnt) => {
      if (cnt === 0) return 'var(--bg-surface-hover)';
      if (cnt === 1) return 'rgba(var(--accent-rgb), 0.35)';
      if (cnt === 2) return 'rgba(var(--accent-rgb), 0.65)';
      return 'var(--accent)';
    };

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div><h1>Streaks &amp; Activity Heatmap</h1><p>Computed strictly from real logged activity — opening the app alone never counts.</p></div>
        </div>

        <div class="grid grid-4" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Overall Current Streak</div><div class="stat-value" style="color:var(--accent);">${d.overallCurrentStreak} days</div></article>
          <article class="stat-card"><div class="stat-label">Longest Streak</div><div class="stat-value">${d.overallLongestStreak} days</div></article>
          <article class="stat-card"><div class="stat-label">Active Days</div><div class="stat-value">${d.totalActiveDays}</div></article>
          <article class="stat-card"><div class="stat-label">Consistency (7D / 30D)</div><div class="stat-value" style="font-size:1.25rem;">${d.weeklyConsistencyPct}% / ${d.monthlyConsistencyPct}%</div></article>
        </div>

        <div class="grid grid-4" style="margin-bottom:18px;">
          ${d.categories.map((c) => `
            <article class="card" style="padding:16px;">
              <div class="stat-label">${escapeHtml(c.label)}</div>
              <div class="stat-value" style="font-size:1.35rem;margin:6px 0;">${c.currentStreak}d</div>
              <div class="text-muted" style="font-size:0.78rem;">Best: ${c.longestStreak}d · ${c.activeDays} active day(s)</div>
            </article>
          `).join('')}
        </div>

        <div class="card">
          <div class="card-header"><div><h2 class="card-title">12-Week Activity Heatmap</h2><p class="card-subtitle">Each square represents real completed tasks, Java topics, coding problems, or wellness targets</p></div></div>
          <div style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;">
            ${d.heatmap.map((h) => `<div title="${h.date}: ${h.count} activity area(s)" style="aspect-ratio:1;max-height:26px;border-radius:5px;background:${cellColor(h.count)};border:1px solid var(--border-subtle);"></div>`).join('')}
          </div>
          <div class="row-between text-muted" style="font-size:0.74rem;margin-top:10px;">
            <span>${d.heatmap[0]?.date || ''}</span><span>Darker accent = more active domains</span><span>${d.heatmap[d.heatmap.length - 1]?.date || ''}</span>
          </div>
        </div>
      </section>
    `;
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load streaks.')}</span></div>`;
  }
}
