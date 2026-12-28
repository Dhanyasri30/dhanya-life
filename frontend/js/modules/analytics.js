import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatCurrency } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { getTodayIso, shiftIsoDate } from '../utils/date-helpers.js';

const SHORT_M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function renderAnalytics(container) {
  const gen = state.settings?.general || {};
  const tz = gen.timeZone || 'Asia/Kolkata';
  const sym = gen.currencySymbol || '₹';
  const code = gen.currencyCode || 'INR';
  const today = getTodayIso(tz);
  const money = (v) => formatCurrency(v ?? 0, sym, code);

  let start = shiftIsoDate(today, -29);
  let end = today;
  let savingsYear = 2027;
  let data = null;

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Aggregating real analytics...</p></div></div>`;

  const load = async () => {
    try {
      data = await api.get(`/api/analytics/overview?start=${start}&end=${end}&savingsYear=${savingsYear}`);
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load analytics.')}</span></div>`;
    }
  };

  const barChart = (items, valueKey, labelKey, maxVal, colorFn) => {
    if (!items.length) return '<p class="text-muted" style="font-size:0.84rem;">No recorded data for this range.</p>';
    const max = Math.max(maxVal || 0, ...items.map((i) => Number(i[valueKey] || 0)), 1);
    return `
      <div class="preview-bars" style="height:140px;align-items:flex-end;gap:4px;">
        ${items.map((it) => {
          const val = Number(it[valueKey] || 0);
          const h = val === 0 ? 2 : Math.max(6, Math.round((val / max) * 100));
          const col = colorFn ? colorFn(it) : 'var(--accent)';
          return `<div class="preview-bar" title="${escapeHtml(it[labelKey])}: ${val}" style="height:${h}%;background:${col};opacity:${val === 0 ? 0.2 : 0.92};"></div>`;
        }).join('')}
      </div>
      <div class="row-between text-muted" style="font-size:0.72rem;margin-top:6px;">
        <span>${escapeHtml(String(items[0][labelKey]))}</span>
        <span>${escapeHtml(String(items[items.length - 1][labelKey]))}</span>
      </div>
    `;
  };

  const render = () => {
    const p = data.productivity;
    const j = data.java;
    const c = data.coding;
    const w = data.water;
    const fm = data.financeMonthly;
    const fy = data.financeYearly;
    const sv = data.savings;
    const st = data.streaks;
    const avgSleep = data.sleep.length ? (data.sleep.reduce((a, s) => a + Number(s.durationHours), 0) / data.sleep.length).toFixed(2) : '0.00';
    const budgetPct = Number(fm.overallBudget) > 0 ? Math.min(100, Math.round((Number(fm.totalExpense) / Number(fm.overallBudget)) * 100)) : 0;

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div><h1>Analytics &amp; Reports</h1><p>100% real data across every life area — charts automatically adapt to your active theme.</p></div>
          <div class="row">
            <button type="button" class="btn btn-secondary btn-sm" id="an-7">7D</button>
            <button type="button" class="btn btn-secondary btn-sm" id="an-30">30D</button>
            <input class="input" type="date" id="an-start" value="${start}" style="width:142px;height:34px;">
            <input class="input" type="date" id="an-end" value="${end}" style="width:142px;height:34px;">
            <button type="button" class="btn btn-primary btn-sm" id="an-export">${icon('download')}<span>Export JSON</span></button>
          </div>
        </div>

        <!-- Top KPI Snapshot -->
        <div class="grid grid-4" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Task Completion</div><div class="stat-value">${p.overall.completionPercentage}%</div><div class="stat-foot">${p.overall.completed} / ${p.overall.total} completed</div></article>
          <article class="stat-card"><div class="stat-label">Java &amp; Coding</div><div class="stat-value">${j.completed} / ${c.solvedProblems}</div><div class="stat-foot">Topics done / problems solved</div></article>
          <article class="stat-card"><div class="stat-label">${savingsYear} Savings</div><div class="stat-value" style="color:var(--status-success);">${escapeHtml(money(sv.yearlyTotalSaved))}</div><div class="stat-foot">Target: ${escapeHtml(money(sv.annualTarget))}</div></article>
          <article class="stat-card"><div class="stat-label">Consistency (30D)</div><div class="stat-value">${st.monthlyConsistencyPct}%</div><div class="stat-foot">Streak: ${st.overallCurrentStreak}d (Best ${st.overallLongestStreak}d)</div></article>
        </div>

        <div class="grid grid-2" style="margin-bottom:18px;">
          <!-- Productivity -->
          <div class="card">
            <h2 class="card-title" style="margin-bottom:4px;">Productivity — Daily Task Completion</h2>
            <p class="card-subtitle" style="margin-bottom:12px;">${p.overall.completed} Done · ${p.overall.pending} Pending · ${p.overall.notCompleted} Missed</p>
            ${barChart([...p.dailyBreakdown].reverse(), 'completionPercentage', 'date', 100, (d) => d.completionPercentage >= 80 ? 'var(--status-success)' : 'var(--accent)')}
          </div>

          <!-- Water -->
          <div class="card">
            <h2 class="card-title" style="margin-bottom:4px;">Health — Water Intake Trend</h2>
            <p class="card-subtitle" style="margin-bottom:12px;">Target: ${w.targetMl.toLocaleString()} ml/day · Sleep avg: ${avgSleep} hrs · ${data.fitness.length} workout(s)</p>
            ${barChart(w.trend, 'totalMl', 'date', w.targetMl, (d) => d.totalMl >= w.targetMl ? 'var(--status-success)' : 'var(--accent)')}
          </div>
        </div>

        <div class="grid grid-2" style="margin-bottom:18px;">
          <!-- Finance -->
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Finance Summary (${escapeHtml(code)})</h2>
            <div class="kv-list" style="margin-bottom:12px;">
              <div class="kv-row"><span class="kv-key">Month Income / Expense</span><span class="kv-val">${escapeHtml(money(fm.totalIncome))} / ${escapeHtml(money(fm.totalExpense))}</span></div>
              <div class="kv-row"><span class="kv-key">Month Budget Used</span><span class="kv-val">${Number(fm.overallBudget) > 0 ? `${budgetPct}%` : 'Budget unset'}</span></div>
              <div class="kv-row"><span class="kv-key">Yearly Net Balance</span><span class="kv-val">${escapeHtml(money(fy.netBalance))}</span></div>
            </div>
            ${fm.spendingByCategory.length ? fm.spendingByCategory.slice(0, 5).map((s) => `
              <div class="stat-bar-row"><div class="row-between" style="font-size:0.8rem;"><strong>${escapeHtml(s.categoryName)}</strong><span>${escapeHtml(money(s.amount))}</span></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, Math.round((Number(s.amount) / Math.max(1, Number(fm.totalExpense))) * 100))}%;background:${escapeHtml(s.colorHex)};"></div></div></div>
            `).join('') : '<p class="text-muted" style="font-size:0.84rem;">No expenses logged this month.</p>'}
          </div>

          <!-- Savings -->
          <div class="card">
            <div class="row-between" style="margin-bottom:12px;">
              <div><h2 class="card-title">Savings — ${savingsYear} Monthly Actuals</h2><p class="card-subtitle">Highest: ${escapeHtml(sv.highestMonthName)} (${escapeHtml(money(sv.highestMonthAmount))}) · Avg ${escapeHtml(money(sv.averageMonthlySavings))}/mo</p></div>
              <select class="select" id="an-svyear" style="width:auto;height:32px;font-size:0.78rem;">
                ${[2026, 2027, 2028].map((y) => `<option value="${y}"${savingsYear === y ? ' selected' : ''}>${y}</option>`).join('')}
              </select>
            </div>
            ${barChart(sv.months.map((m) => ({ label: SHORT_M[m.month - 1], val: Number(m.actualSaved), ok: m.targetAchieved })), 'val', 'label', Number(sv.defaultMonthlyTarget), (d) => d.ok ? 'var(--status-success)' : 'var(--accent)')}
          </div>
        </div>

        <div class="grid grid-2">
          <!-- Learning -->
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Learning Progress</h2>
            <div class="kv-list">
              <div class="kv-row"><span class="kv-key">Java Roadmap</span><span class="kv-val">${j.completed} / ${j.total} (${j.completionPercentage}%)</span></div>
              <div class="kv-row"><span class="kv-key">Coding Solved (E / M / H)</span><span class="kv-val">${c.byDifficultySolved.EASY || 0} / ${c.byDifficultySolved.MEDIUM || 0} / ${c.byDifficultySolved.HARD || 0}</span></div>
            </div>
          </div>

          <!-- Consistency -->
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Consistency &amp; Streaks</h2>
            <div class="kv-list">
              <div class="kv-row"><span class="kv-key">Overall Active Days</span><span class="kv-val">${st.totalActiveDays}</span></div>
              <div class="kv-row"><span class="kv-key">7-Day Consistency</span><span class="kv-val">${st.weeklyConsistencyPct}%</span></div>
              <div class="kv-row"><span class="kv-key">30-Day Consistency</span><span class="kv-val">${st.monthlyConsistencyPct}%</span></div>
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#an-7')?.addEventListener('click', () => { start = shiftIsoDate(today, -6); end = today; load(); });
    container.querySelector('#an-30')?.addEventListener('click', () => { start = shiftIsoDate(today, -29); end = today; load(); });
    container.querySelector('#an-start')?.addEventListener('change', (e) => { if (e.target.value) { start = e.target.value; load(); } });
    container.querySelector('#an-end')?.addEventListener('change', (e) => { if (e.target.value) { end = e.target.value; load(); } });
    container.querySelector('#an-svyear')?.addEventListener('change', (e) => { savingsYear = Number(e.target.value); load(); });
    container.querySelector('#an-export')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `dhanya-analytics-${start}-to-${end}.json`;
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      showToast('Analytics report exported!', 'success');
    });
  };

  await load();
}
