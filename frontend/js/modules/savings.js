import { api } from '../api.js';
import { state } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatCurrency } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function renderSavings(container) {
  const gen = state.settings?.general || {};
  const tz = gen.timeZone || 'Asia/Kolkata';
  const sym = gen.currencySymbol || '₹';
  const code = gen.currencyCode || 'INR';
  const today = getTodayIso(tz);
  const currentMonthNow = Number(today.split('-')[1]);

  let year = 2027;
  let data = null;

  const money = (v) => formatCurrency(v ?? 0, sym, code);

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading 12-Month Savings Tracker...</p></div></div>`;

  const load = async () => {
    try {
      data = await api.get(`/api/savings?year=${year}&currentMonth=${currentMonthNow}`);
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load savings tracker.')}</span></div>`;
    }
  };

  const openModal = (html, onBind) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="s-bg"><div class="modal-dialog">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#s-bg')?.addEventListener('click', (e) => { if (e.target.id === 's-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    onBind(root, close);
  };

  const openDepositModal = (targetMonth, existing = null) => {
    const mm = String(targetMonth).padStart(2, '0');
    const defaultDate = existing?.depositDate || `${year}-${mm}-01`;
    openModal(`
      <div class="modal-header">
        <h3>${existing ? 'Edit Savings Deposit' : `Add Deposit — ${SHORT_MONTHS[targetMonth - 1]} ${year}`}</h3>
        <button type="button" class="btn-icon" data-close>${icon('x')}</button>
      </div>
      <p class="text-secondary" style="font-size:0.84rem;margin-bottom:12px;">
        Save any positive amount — <strong>${escapeHtml(money(data.defaultMonthlyTarget))}</strong> is only a target, never a maximum limit!
      </p>
      <div class="row" style="margin-bottom:12px;">
        ${[100, 200, 500, 1000].map((amt) => `<button type="button" class="btn btn-secondary btn-sm" data-quick-amt="${amt}">${escapeHtml(sym)}${amt}</button>`).join('')}
      </div>
      <form id="dep-form" class="stack" style="gap:12px;">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="dp-amt">Custom Amount (${escapeHtml(sym)})</label>
            <input class="input" id="dp-amt" type="number" step="0.01" min="0.01" required value="${escapeHtml(existing?.amount ?? '')}" placeholder="e.g., 1500">
          </div>
          <div class="form-group">
            <label class="form-label" for="dp-date">Deposit Date</label>
            <input class="input" id="dp-date" type="date" required value="${escapeHtml(defaultDate)}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="dp-notes">Notes (optional)</label>
          <input class="input" id="dp-notes" maxlength="300" value="${escapeHtml(existing?.notes || '')}" placeholder="Cash saved, UPI transfer to piggy bank...">
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Record Deposit'}</button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelectorAll('[data-quick-amt]').forEach((b) => {
        b.addEventListener('click', () => {
          root.querySelector('#dp-amt').value = b.getAttribute('data-quick-amt');
          root.querySelector('#dp-amt').focus();
        });
      });
      root.querySelector('#dep-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const dateVal = root.querySelector('#dp-date').value;
        const [dy, dm] = dateVal.split('-').map(Number);
        const payload = {
          depositDate: dateVal,
          depositYear: dy || year,
          depositMonth: dm || targetMonth,
          amount: Number(root.querySelector('#dp-amt').value),
          notes: root.querySelector('#dp-notes').value.trim()
        };
        try {
          if (existing) {
            await api.put(`/api/savings/deposits/${existing.id}`, payload);
            showToast('Deposit updated! Yearly total recalculated.', 'success');
          } else {
            await api.post('/api/savings/deposits', payload);
            showToast(`${money(payload.amount)} saved! Yearly total updated.`, 'success');
          }
          close();
          await load();
        } catch (err) { showToast(err.message || 'Could not save deposit.', 'error'); }
      });
    });
  };

  const openMonthTargetModal = (mObj) => {
    openModal(`
      <div class="modal-header">
        <h3>Target Override — ${escapeHtml(mObj.monthName)}</h3>
        <button type="button" class="btn-icon" data-close>${icon('x')}</button>
      </div>
      <form id="mt-form" class="stack" style="gap:12px;">
        <div class="form-group">
          <label class="form-label">Monthly Target (${escapeHtml(sym)})</label>
          <input class="input" id="mt-amt" type="number" step="0.01" min="0" required value="${escapeHtml(mObj.targetAmount)}">
          <span class="form-hint">Default target from Settings: ${escapeHtml(money(data.defaultMonthlyTarget))}. Preserves all existing deposits.</span>
        </div>
        <div class="modal-footer">
          ${mObj.hasOverride ? `<button type="button" class="btn btn-secondary" id="mt-reset">Reset to Default</button>` : ''}
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="submit" class="btn btn-primary">Save Target</button>
        </div>
      </form>
    `, (root, close) => {
      root.querySelector('#mt-reset')?.addEventListener('click', async () => {
        await api.delete(`/api/savings/month-target?year=${year}&month=${mObj.month}`);
        showToast('Reset to default monthly target.', 'info');
        close();
        await load();
      });
      root.querySelector('#mt-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.put('/api/savings/month-target', {
            year, month: mObj.month, monthlyTargetAmount: Number(root.querySelector('#mt-amt').value), notes: ''
          });
          showToast('Monthly target override saved.', 'success');
          close();
          await load();
        } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
      });
    });
  };

  const buildCumulativeSvg = (months) => {
    const vals = months.map((m) => Number(m.cumulativeYearTotal));
    const max = Math.max(Number(data.annualTarget), ...vals, 500);
    const w = 540, h = 155, pad = 22;
    const pts = vals.map((v, i) => {
      const x = pad + (i / 11) * (w - pad * 2);
      const y = h - pad - (v / max) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    const targetY = h - pad - (Number(data.annualTarget) / max) * (h - pad * 2);

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:155px;display:block;">
        ${Number(data.annualTarget) > 0 ? `<line x1="${pad}" x2="${w - pad}" y1="${targetY.toFixed(1)}" y2="${targetY.toFixed(1)}" stroke="var(--status-success)" stroke-dasharray="5,4" stroke-width="1.5" opacity="0.7"><title>Annual Target: ${money(data.annualTarget)}</title></line>` : ''}
        <polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
        ${vals.map((v, i) => {
          const x = pad + (i / 11) * (w - pad * 2);
          const y = h - pad - (v / max) * (h - pad * 2);
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="var(--accent)"><title>${SHORT_MONTHS[i]}: Cumulative ${money(v)}</title></circle>`;
        }).join('')}
      </svg>
      <div class="row-between text-muted" style="font-size:0.72rem;margin-top:4px;">
        <span>Jan</span><span>Dashed green = Annual Baseline (${escapeHtml(money(data.annualTarget))})</span><span>Dec</span>
      </div>
    `;
  };

  const render = () => {
    const annualPct = Number(data.annualTarget) > 0
      ? Math.round((Number(data.yearlyTotalSaved) / Number(data.annualTarget)) * 100) : 0;
    const maxMonth = Math.max(Number(data.defaultMonthlyTarget), ...data.months.map((m) => Number(m.actualSaved)), 500);

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Savings Tracker — ${year}</h1>
            <p><strong>${escapeHtml(money(data.defaultMonthlyTarget))}/month</strong> is a baseline target, <strong>NOT</strong> a maximum limit. Yearly total always equals the sum of all actual deposits.</p>
          </div>
          <div class="row">
            <select class="select" id="sv-year" style="width:auto;">
              ${[2026, 2027, 2028, 2029, 2030].map((y) => `<option value="${y}"${year === y ? ' selected' : ''}>${y}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-secondary btn-sm" data-go="settings">${icon('settings')}<span>Default Target</span></button>
            <button type="button" class="btn btn-primary" id="sv-quick-add">${icon('plus')}<span>Add Deposit</span></button>
          </div>
        </div>

        ${data.annualTargetExceeded ? `
          <div class="alert alert-success" style="margin-bottom:18px;">
            ${icon('trophy')}
            <span><strong>Annual Target Exceeded!</strong> You saved ${escapeHtml(money(data.yearlyTotalSaved))} against your ${escapeHtml(money(data.annualTarget))} baseline — exceeding it by <strong>${escapeHtml(money(data.annualExceededBy))}</strong>!</span>
          </div>
        ` : ''}

        <!-- Annual Progress -->
        <div class="card" style="margin-bottom:18px;">
          <div class="row-between" style="margin-bottom:8px;">
            <strong>Annual Savings Progress (${year})</strong>
            <span class="badge ${data.annualTargetAchieved ? 'badge-success' : 'badge-accent'}">
              ${escapeHtml(money(data.yearlyTotalSaved))} / ${escapeHtml(money(data.annualTarget))} (${annualPct}%)
            </span>
          </div>
          <div class="progress-track" style="height:12px;">
            <div class="progress-fill" style="width:${Math.min(100, annualPct)}%;${data.annualTargetAchieved ? 'background:var(--status-success);' : ''}"></div>
          </div>
          <div class="row-between text-muted" style="font-size:0.78rem;margin-top:8px;">
            <span>${data.annualTargetAchieved ? `Exceeded baseline by ${escapeHtml(money(data.annualExceededBy))}` : `Remaining to annual baseline: ${escapeHtml(money(data.remainingToAnnualTarget))}`}</span>
            <span>No fake entries · Actual deposits sum only</span>
          </div>
        </div>

        <!-- 10 Dashboard Metrics -->
        <div class="grid grid-4" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Total Saved (${year})</div><div class="stat-value" style="color:var(--accent);">${escapeHtml(money(data.yearlyTotalSaved))}</div><div class="stat-foot">${data.totalDepositsCount} deposit(s)</div></article>
          <article class="stat-card"><div class="stat-label">Current Month Saved</div><div class="stat-value">${escapeHtml(money(data.currentMonthSaved))}</div><div class="stat-foot">Default target: ${escapeHtml(money(data.defaultMonthlyTarget))}</div></article>
          <article class="stat-card"><div class="stat-label">Months Target Achieved</div><div class="stat-value" style="color:var(--status-success);">${data.monthsTargetAchieved} / 12</div><div class="stat-foot">Baseline ${escapeHtml(money(data.annualTarget))}/yr</div></article>
          <article class="stat-card"><div class="stat-label">Highest Month / Avg</div><div class="stat-value" style="font-size:1.15rem;">${escapeHtml(money(data.highestMonthAmount))}</div><div class="stat-foot">${escapeHtml(data.highestMonthName)} · Avg ${escapeHtml(money(data.averageMonthlySavings))}/mo</div></article>
        </div>

        <!-- Charts -->
        <div class="grid grid-2" style="margin-bottom:18px;">
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Monthly Actual Savings vs Target</h2>
            <div class="preview-bars" style="height:155px;align-items:flex-end;gap:6px;">
              ${data.months.map((m) => {
                const h = Number(m.actualSaved) === 0 ? 2 : Math.max(6, Math.round((Number(m.actualSaved) / maxMonth) * 100));
                const col = m.targetExceeded ? 'var(--status-success)' : (m.targetAchieved ? 'var(--accent)' : 'rgba(148,163,184,0.55)');
                return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;">
                  <div class="preview-bar" title="${m.monthName}: ${money(m.actualSaved)} (target ${money(m.targetAmount)})" style="width:100%;height:${h}%;background:${col};"></div>
                  <span style="font-size:0.65rem;color:var(--text-muted);">${SHORT_MONTHS[m.month - 1]}</span>
                </div>`;
              }).join('')}
            </div>
          </div>
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Cumulative Yearly Savings</h2>
            ${buildCumulativeSvg(data.months)}
          </div>
        </div>

        <!-- 12 Monthly Sections -->
        <div class="grid grid-3" style="margin-bottom:18px;">
          ${data.months.map((m) => {
            const pct = Number(m.targetAmount) > 0 ? Math.round((Number(m.actualSaved) / Number(m.targetAmount)) * 100) : 0;
            return `
              <article class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px;${m.targetAchieved ? 'border-color:rgba(16,185,129,0.45);' : ''}">
                <div class="row-between">
                  <strong>${escapeHtml(m.monthName)}</strong>
                  ${m.targetExceeded
                    ? `<span class="badge badge-success">+${escapeHtml(money(m.exceededBy))} Over!</span>`
                    : (m.targetAchieved ? '<span class="badge badge-success">Achieved</span>' : '<span class="badge badge-neutral">In Progress</span>')}
                </div>
                <div style="font-size:1.4rem;font-weight:800;">${escapeHtml(money(m.actualSaved))}</div>
                <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, pct)}%;${m.targetAchieved ? 'background:var(--status-success);' : ''}"></div></div>
                <div class="row-between text-muted" style="font-size:0.75rem;">
                  <span>Target: ${escapeHtml(money(m.targetAmount))}${m.hasOverride ? ' *' : ''}</span>
                  <span>${m.targetAchieved ? `${pct}%` : `${escapeHtml(money(m.remainingToTarget))} left`}</span>
                </div>
                <div class="row" style="gap:6px;margin-top:2px;">
                  <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-add-m="${m.month}">${icon('plus')}<span>Add Deposit</span></button>
                  <button type="button" class="btn btn-secondary btn-sm" data-target-m="${m.month}" title="Set custom target for this month">${icon('settings')}</button>
                </div>
                ${m.deposits.length ? `
                  <div style="border-top:1px solid var(--border-subtle);padding-top:8px;display:flex;flex-direction:column;gap:4px;">
                    ${m.deposits.map((d) => `
                      <div class="row-between" style="font-size:0.76rem;">
                        <span><strong>${escapeHtml(money(d.amount))}</strong> <span class="text-muted">${escapeHtml(d.depositDate)}</span></span>
                        <span class="row" style="gap:2px;">
                          <button type="button" class="btn-icon" style="width:24px;height:24px;" data-edit-dep="${d.id}" title="Edit">${icon('edit')}</button>
                          <button type="button" class="btn-icon" style="width:24px;height:24px;" data-del-dep="${d.id}" title="Delete">${icon('trash')}</button>
                        </span>
                      </div>
                    `).join('')}
                  </div>
                ` : '<span class="text-muted" style="font-size:0.74rem;">No deposits recorded (₹0)</span>'}
              </article>
            `;
          }).join('')}
        </div>

        <!-- Complete Deposit History -->
        <div class="card">
          <h2 class="card-title" style="margin-bottom:12px;">Complete ${year} Deposit History (${data.totalDepositsCount})</h2>
          ${data.allDeposits.length ? `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>Date</th><th>Month</th><th>Amount</th><th>Notes</th><th></th></tr></thead>
              <tbody>${data.allDeposits.map((d) => `
                <tr>
                  <td class="font-mono">${d.depositDate}</td>
                  <td>${SHORT_MONTHS[d.depositMonth - 1]} ${d.depositYear}</td>
                  <td><strong style="color:var(--status-success);">${escapeHtml(money(d.amount))}</strong></td>
                  <td style="white-space:normal;">${escapeHtml(d.notes || '—')}</td>
                  <td>
                    <button type="button" class="btn-icon" data-edit-dep="${d.id}">${icon('edit')}</button>
                    <button type="button" class="btn-icon" data-del-dep="${d.id}">${icon('trash')}</button>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table></div>
          ` : `<div class="empty-state">${icon('piggyBank')}<strong>No savings deposits recorded for ${year} yet</strong><p>Click "Add Deposit" on any month to log your real savings.</p></div>`}
        </div>
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => navigate(b.getAttribute('data-go'))));
    container.querySelector('#sv-year')?.addEventListener('change', (e) => { year = Number(e.target.value); load(); });
    container.querySelector('#sv-quick-add')?.addEventListener('click', () => openDepositModal(currentMonthNow));
    container.querySelectorAll('[data-add-m]').forEach((b) => b.addEventListener('click', () => openDepositModal(Number(b.getAttribute('data-add-m')))));
    container.querySelectorAll('[data-target-m]').forEach((b) => b.addEventListener('click', () => {
      const m = data.months.find((x) => x.month === Number(b.getAttribute('data-target-m')));
      if (m) openMonthTargetModal(m);
    }));
    container.querySelectorAll('[data-edit-dep]').forEach((b) => b.addEventListener('click', () => {
      const d = data.allDeposits.find((x) => x.id === b.getAttribute('data-edit-dep'));
      if (d) openDepositModal(d.depositMonth, d);
    }));
    container.querySelectorAll('[data-del-dep]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Savings Deposit', message: 'Are you sure you want to delete this item?', detail: 'Your monthly and yearly savings totals will recalculate immediately.' }))) return;
      await api.delete(`/api/savings/deposits/${b.getAttribute('data-del-dep')}`);
      showToast('Deposit deleted. Yearly total recalculated.', 'success');
      await load();
    }));
  };

  await load();
}
