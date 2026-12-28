import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatDateTime } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';

export async function renderRewards(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const tf = state.settings?.general?.timeFormat || '12H';
  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Stars &amp; XP...</p></div></div>`;

  const load = async () => {
    try {
      const d = await api.get('/api/rewards');
      const pct = Math.min(100, Math.round((d.xpIntoLevel / Math.max(1, d.xpForNextLevel)) * 100));
      const reversedKeys = new Set(d.transactions.filter((t) => t.sourceType === 'REVERSAL').map((t) => t.rewardKey));

      container.innerHTML = `
        <section class="page-view">
          <div class="page-header">
            <div><h1>Stars &amp; XP</h1><p>Separate Stars and XP systems with protected audit history. Incorrect or duplicate entries can be safely reversed without erasing ledger history.</p></div>
          </div>

          <div class="grid grid-4" style="margin-bottom:18px;">
            <article class="stat-card"><div class="stat-label">Total Stars</div><div class="stat-value" style="color:#F59E0B;">${d.totalStars} ★</div><div class="stat-foot">Never removed on streak break</div></article>
            <article class="stat-card"><div class="stat-label">Total XP</div><div class="stat-value" style="color:var(--accent);">${d.totalXp} XP</div><div class="stat-foot">Separate from Stars</div></article>
            <article class="stat-card"><div class="stat-label">Current Level</div><div class="stat-value">Lv ${d.levelNumber}</div><div class="stat-foot">${escapeHtml(d.levelName)}</div></article>
            <article class="stat-card">
              <div class="stat-label">Next Level Progress</div>
              <div class="stat-value" style="font-size:1.25rem;">${d.xpIntoLevel} / ${d.xpForNextLevel}</div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
            </article>
          </div>

          <div class="card">
            <div class="card-header"><div><h2 class="card-title">Reward Transaction Ledger (${d.transactions.length})</h2><p class="card-subtitle">Unique reward keys prevent duplicate awards. Use Reverse only to correct an erroneous entry.</p></div></div>
            ${d.transactions.length ? `
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th>Date</th><th>Source</th><th>Description</th><th>Stars</th><th>XP</th><th></th></tr></thead>
                <tbody>${d.transactions.map((t) => {
                  const isRev = t.sourceType === 'REVERSAL';
                  const alreadyReversed = reversedKeys.has(`REV:${t.id}`);
                  return `
                  <tr>
                    <td class="font-mono" style="font-size:0.78rem;">${escapeHtml(formatDateTime(t.createdAt, tz, tf))}</td>
                    <td><span class="badge ${isRev ? 'badge-warning' : 'badge-neutral'}">${escapeHtml(t.sourceType)}</span></td>
                    <td style="white-space:normal;">${escapeHtml(t.description)}</td>
                    <td style="color:${t.starsDelta < 0 ? 'var(--danger, #EF4444)' : '#F59E0B'};font-weight:700;">${t.starsDelta >= 0 ? '+' : ''}${t.starsDelta} ★</td>
                    <td style="color:${t.xpDelta < 0 ? 'var(--danger, #EF4444)' : 'var(--accent)'};font-weight:700;">${t.xpDelta >= 0 ? '+' : ''}${t.xpDelta} XP</td>
                    <td>
                      ${!isRev && !alreadyReversed
                        ? `<button type="button" class="btn btn-ghost btn-sm" data-rev-tx="${t.id}" title="Safely reverse this reward">${icon('rotateCcw')}<span>Reverse</span></button>`
                        : (alreadyReversed ? '<span class="text-muted" style="font-size:0.72rem;">Reversed</span>' : '')}
                    </td>
                  </tr>`;
                }).join('')}
                </tbody>
              </table></div>
            ` : `<div class="empty-state">${icon('star')}<strong>No rewards earned yet</strong><p>Complete tasks, Java topics, coding problems, water targets, or savings milestones to earn Stars &amp; XP.</p></div>`}
          </div>
        </section>
      `;

      container.querySelectorAll('[data-rev-tx]').forEach((b) => b.addEventListener('click', async () => {
        const ok = await confirmDelete({
          title: 'Reverse Reward Entry',
          message: 'Are you sure you want to reverse this reward transaction?',
          detail: 'To protect historical audit integrity, a compensating reversal entry will be added rather than deleting the original record.',
          confirmLabel: 'Reverse Reward'
        });
        if (!ok) return;
        try {
          await api.post(`/api/rewards/${b.getAttribute('data-rev-tx')}/reverse`, {});
          showToast('Reward entry reversed safely.', 'success');
          await load();
        } catch (err) { showToast(err.message || 'Could not reverse reward.', 'error'); }
      }));
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load rewards.')}</span></div>`;
    }
  };

  await load();
}
