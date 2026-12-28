import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatCurrency } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function renderFinance(container) {
  const gen = state.settings?.general || {};
  const tz = gen.timeZone || 'Asia/Kolkata';
  const sym = gen.currencySymbol || '₹';
  const code = gen.currencyCode || 'INR';
  const today = getTodayIso(tz);
  const [ty, tm] = today.split('-').map(Number);

  let year = ty;
  let month = tm;
  let categories = [];
  let monthly = null;
  let yearly = null;
  let typeFilter = 'ALL';
  let search = '';

  const money = (v) => formatCurrency(v ?? 0, sym, code);

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Finance Manager...</p></div></div>`;

  const load = async () => {
    try {
      const [cats, mon, yr] = await Promise.all([
        api.get('/api/finance/categories'),
        api.get(`/api/finance/monthly?year=${year}&month=${month}`),
        api.get(`/api/finance/yearly?year=${year}`)
      ]);
      categories = cats; monthly = mon; yearly = yr;
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load finance data.')}</span></div>`;
    }
  };

  const openModal = (html, onBind) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop" id="f-bg"><div class="modal-dialog">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#f-bg')?.addEventListener('click', (e) => { if (e.target.id === 'f-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    onBind(root, close);
  };

  const openTxModal = (existing = null) => {
    const defaultType = existing?.txType || 'EXPENSE';
    openModal(`
      <div class="modal-header"><h3>${existing ? 'Edit Transaction' : 'Add Transaction'}</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
      <form id="tx-form" class="stack" style="gap:12px;">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Type</label><select class="select" id="tx-type"><option value="EXPENSE"${defaultType === 'EXPENSE' ? ' selected' : ''}>Expense</option><option value="INCOME"${defaultType === 'INCOME' ? ' selected' : ''}>Income</option></select></div>
          <div class="form-group"><label class="form-label">Amount (${escapeHtml(sym)})</label><input class="input" id="tx-amt" type="number" step="0.01" min="0.01" required value="${escapeHtml(existing?.amount ?? '')}"></div>
          <div class="form-group"><label class="form-label">Date</label><input class="input" id="tx-date" type="date" required value="${escapeHtml(existing?.txDate || `${year}-${String(month).padStart(2, '0')}-01`)}"></div>
          <div class="form-group"><label class="form-label">Category</label><select class="select" id="tx-cat"></select></div>
        </div>
        <div class="form-group"><label class="form-label">Description</label><input class="input" id="tx-desc" required maxlength="300" value="${escapeHtml(existing?.description || '')}" placeholder="e.g., College canteen lunch"></div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Payment Method</label><input class="input" id="tx-pay" maxlength="40" value="${escapeHtml(existing?.paymentMethod || '')}" placeholder="UPI, Cash, Card..."></div>
          <div class="form-group"><label class="form-label">Notes</label><input class="input" id="tx-notes" maxlength="500" value="${escapeHtml(existing?.notes || '')}"></div>
        </div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">${existing ? 'Save' : 'Add Transaction'}</button></div>
      </form>
    `, (root, close) => {
      const syncCats = () => {
        const tp = root.querySelector('#tx-type').value;
        const list = categories.filter((c) => c.kind === tp);
        root.querySelector('#tx-cat').innerHTML = `<option value="">Uncategorized</option>` +
          list.map((c) => `<option value="${c.id}"${existing?.categoryId === c.id ? ' selected' : ''}>${escapeHtml(c.name)}</option>`).join('');
      };
      syncCats();
      root.querySelector('#tx-type').addEventListener('change', syncCats);
      root.querySelector('#tx-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          txType: root.querySelector('#tx-type').value,
          amount: Number(root.querySelector('#tx-amt').value),
          txDate: root.querySelector('#tx-date').value,
          categoryId: root.querySelector('#tx-cat').value || null,
          description: root.querySelector('#tx-desc').value.trim(),
          paymentMethod: root.querySelector('#tx-pay').value.trim(),
          notes: root.querySelector('#tx-notes').value.trim()
        };
        try {
          if (existing) await api.put(`/api/finance/transactions/${existing.id}`, payload);
          else await api.post('/api/finance/transactions', payload);
          showToast('Transaction saved!', 'success');
          close();
          await load();
        } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
      });
    });
  };

  const openBudgetModal = () => {
    openModal(`
      <div class="modal-header"><h3>Set Monthly Budget (${MONTHS[month - 1]} ${year})</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
      <form id="bg-form" class="stack" style="gap:12px;">
        <div class="form-group"><label class="form-label">Overall Monthly Budget (${escapeHtml(sym)})</label><input class="input" id="bg-amt" type="number" step="0.01" min="0" required value="${escapeHtml(monthly.overallBudget ?? 0)}"></div>
        <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save Budget</button></div>
      </form>
    `, (root, close) => {
      root.querySelector('#bg-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.put('/api/finance/budgets', { year, month, categoryId: null, budgetAmount: Number(root.querySelector('#bg-amt').value) });
          showToast('Monthly budget updated!', 'success');
          close();
          await load();
        } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
      });
    });
  };

  const openCatsModal = () => {
    const draw = (root, close) => {
      root.innerHTML = `
        <div class="modal-backdrop" id="f-bg"><div class="modal-dialog">
          <div class="modal-header"><h3>Finance Categories</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
          <form id="fc-form" class="row" style="margin-bottom:14px;">
            <input class="input" id="fc-name" required maxlength="60" placeholder="Category name" style="flex:1;">
            <select class="select" id="fc-kind" style="width:110px;"><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select>
            <input type="color" id="fc-col" class="color-picker-input" value="#3B82F6" style="width:42px;height:40px;">
            <button type="submit" class="btn btn-primary btn-sm">Add</button>
          </form>
          <div class="kv-list" style="max-height:280px;overflow-y:auto;">
            ${categories.map((c) => `
              <div class="kv-row">
                <span class="row" style="gap:8px;"><span class="cat-dot" style="background:${escapeHtml(c.colorHex)};"></span><strong>${escapeHtml(c.name)}</strong><span class="badge badge-neutral">${c.kind}</span></span>
                <button type="button" class="btn-icon" data-del-fc="${c.id}">${icon('trash')}</button>
              </div>
            `).join('')}
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Done</button></div>
        </div></div>
      `;
      root.querySelector('#f-bg')?.addEventListener('click', (e) => { if (e.target.id === 'f-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
      root.querySelector('#fc-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.post('/api/finance/categories', {
            name: root.querySelector('#fc-name').value.trim(),
            kind: root.querySelector('#fc-kind').value,
            colorHex: root.querySelector('#fc-col').value
          });
          categories = await api.get('/api/finance/categories');
          draw(root, close);
        } catch (err) { showToast(err.message || 'Could not add category.', 'error'); }
      });
      root.querySelectorAll('[data-del-fc]').forEach((b) => b.addEventListener('click', async () => {
        await api.delete(`/api/finance/categories/${b.getAttribute('data-del-fc')}`);
        categories = await api.get('/api/finance/categories');
        draw(root, close);
      }));
    };
    const root = document.getElementById('modal-root');
    draw(root, () => { root.innerHTML = ''; load(); });
  };

  const render = () => {
    const filtered = monthly.transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.txType !== typeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return tx.description.toLowerCase().includes(q) || tx.categoryName.toLowerCase().includes(q);
      }
      return true;
    });
    const maxSpend = Math.max(...monthly.spendingByCategory.map((s) => Number(s.amount)), 1);

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Finance Manager</h1>
            <p>Track income, expenses, budgets, and spending analytics in ${escapeHtml(code)} (${escapeHtml(sym)}).</p>
          </div>
          <div class="row">
            <select class="select" id="fn-month" style="width:auto;">${MONTHS.map((m, i) => `<option value="${i + 1}"${month === i + 1 ? ' selected' : ''}>${m}</option>`).join('')}</select>
            <input class="input" id="fn-year" type="number" min="2020" max="2100" value="${year}" style="width:92px;">
            <button type="button" class="btn btn-secondary btn-sm" id="fn-cats-btn">${icon('tag')}<span>Categories</span></button>
            <button type="button" class="btn btn-secondary btn-sm" id="fn-budget-btn">Budget</button>
            <button type="button" class="btn btn-primary" id="fn-add-btn">${icon('plus')}<span>Add Transaction</span></button>
          </div>
        </div>

        <div class="grid grid-4" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Monthly Income</div><div class="stat-value" style="color:var(--status-success);">${escapeHtml(money(monthly.totalIncome))}</div><div class="stat-foot">Year: ${escapeHtml(money(yearly.totalIncome))}</div></article>
          <article class="stat-card"><div class="stat-label">Monthly Expenses</div><div class="stat-value" style="color:var(--status-danger);">${escapeHtml(money(monthly.totalExpense))}</div><div class="stat-foot">Year: ${escapeHtml(money(yearly.totalExpense))}</div></article>
          <article class="stat-card"><div class="stat-label">Net Balance</div><div class="stat-value">${escapeHtml(money(monthly.netBalance))}</div><div class="stat-foot">Year: ${escapeHtml(money(yearly.netBalance))}</div></article>
          <article class="stat-card">
            <div class="stat-label">Budget Remaining</div>
            <div class="stat-value">${Number(monthly.overallBudget) > 0 ? escapeHtml(money(monthly.remainingBudget)) : 'Unset'}</div>
            <div class="stat-foot">Budget: ${escapeHtml(money(monthly.overallBudget))}</div>
          </article>
        </div>

        <div class="grid grid-2" style="align-items:start;margin-bottom:18px;">
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Spending by Category (${MONTHS[month - 1]} ${year})</h2>
            ${monthly.spendingByCategory.length ? monthly.spendingByCategory.map((s) => `
              <div class="stat-bar-row">
                <div class="row-between" style="font-size:0.84rem;"><span class="row" style="gap:7px;"><span class="cat-dot" style="background:${escapeHtml(s.colorHex)};"></span><strong>${escapeHtml(s.categoryName)}</strong></span><span>${escapeHtml(money(s.amount))}</span></div>
                <div class="progress-track"><div class="progress-fill" style="width:${Math.round((Number(s.amount) / maxSpend) * 100)}%;background:${escapeHtml(s.colorHex)};"></div></div>
              </div>
            `).join('') : '<p class="text-muted" style="font-size:0.86rem;">No expenses recorded for this month yet.</p>'}
          </div>
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">${year} Yearly Summary</h2>
            <div class="kv-list">
              <div class="kv-row"><span class="kv-key">Total Income</span><span class="kv-val" style="color:var(--status-success);">${escapeHtml(money(yearly.totalIncome))}</span></div>
              <div class="kv-row"><span class="kv-key">Total Expenses</span><span class="kv-val" style="color:var(--status-danger);">${escapeHtml(money(yearly.totalExpense))}</span></div>
              <div class="kv-row"><span class="kv-key">Yearly Net Balance</span><span class="kv-val">${escapeHtml(money(yearly.netBalance))}</span></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="toolbar">
            <div class="search-box">${icon('search')}<input class="input" id="fn-search" placeholder="Search transactions..." value="${escapeHtml(search)}"></div>
            <select class="select" id="fn-type" style="width:auto;">
              <option value="ALL"${typeFilter === 'ALL' ? ' selected' : ''}>All Types</option>
              <option value="INCOME"${typeFilter === 'INCOME' ? ' selected' : ''}>Income</option>
              <option value="EXPENSE"${typeFilter === 'EXPENSE' ? ' selected' : ''}>Expense</option>
            </select>
          </div>
          ${filtered.length ? `
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th>Amount</th><th></th></tr></thead>
              <tbody>${filtered.map((tx) => `
                <tr>
                  <td class="font-mono">${tx.txDate}</td>
                  <td><strong>${escapeHtml(tx.description)}</strong>${tx.paymentMethod ? ` <span class="text-muted" style="font-size:0.76rem;">(${escapeHtml(tx.paymentMethod)})</span>` : ''}</td>
                  <td><span class="badge badge-neutral"><span class="cat-dot" style="background:${escapeHtml(tx.categoryColor)};"></span>${escapeHtml(tx.categoryName)}</span></td>
                  <td><span class="badge ${tx.txType === 'INCOME' ? 'badge-success' : 'badge-danger'}">${tx.txType}</span></td>
                  <td style="font-weight:700;color:${tx.txType === 'INCOME' ? 'var(--status-success)' : 'var(--status-danger)'};">${tx.txType === 'INCOME' ? '+' : '-'}${escapeHtml(money(tx.amount))}</td>
                  <td>
                    <button type="button" class="btn-icon" data-edit-tx="${tx.id}">${icon('edit')}</button>
                    <button type="button" class="btn-icon" data-del-tx="${tx.id}">${icon('trash')}</button>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table></div>
          ` : `<div class="empty-state">${icon('wallet')}<strong>No transactions for ${MONTHS[month - 1]} ${year}</strong></div>`}
        </div>
      </section>
    `;

    container.querySelector('#fn-month')?.addEventListener('change', (e) => { month = Number(e.target.value); load(); });
    container.querySelector('#fn-year')?.addEventListener('change', (e) => { const y = Number(e.target.value); if (y >= 2020 && y <= 2100) { year = y; load(); } });
    container.querySelector('#fn-add-btn')?.addEventListener('click', () => openTxModal(null));
    container.querySelector('#fn-cats-btn')?.addEventListener('click', openCatsModal);
    container.querySelector('#fn-budget-btn')?.addEventListener('click', openBudgetModal);
    container.querySelector('#fn-search')?.addEventListener('input', (e) => { search = e.target.value; render(); container.querySelector('#fn-search')?.focus(); });
    container.querySelector('#fn-type')?.addEventListener('change', (e) => { typeFilter = e.target.value; render(); });
    container.querySelectorAll('[data-edit-tx]').forEach((b) => b.addEventListener('click', () => {
      const tx = monthly.transactions.find((x) => x.id === b.getAttribute('data-edit-tx'));
      if (tx) openTxModal(tx);
    }));
    container.querySelectorAll('[data-del-tx]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Transaction', message: 'Are you sure you want to delete this item?', detail: 'Monthly and yearly totals will recalculate immediately.' }))) return;
      await api.delete(`/api/finance/transactions/${b.getAttribute('data-del-tx')}`);
      await load();
    }));
  };

  await load();
}
