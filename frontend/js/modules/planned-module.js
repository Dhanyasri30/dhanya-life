import { state } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatCurrency } from '../utils/escape.js';

export function renderPlannedModule(container, meta) {
  const targets = state.settings?.targets || {};
  const general = state.settings?.general || {};
  let targetSummary = '';

  if (meta.targetKey === 'waterTargetMl') {
    targetSummary = `Current configured target: <strong>${escapeHtml(String(targets.waterTargetMl ?? 4000))} ml / day</strong>`;
  } else if (meta.targetKey === 'javaTopicDailyTarget') {
    targetSummary = `Current configured target: <strong>${escapeHtml(String(targets.javaTopicDailyTarget ?? 2))} Java topics / day</strong>`;
  } else if (meta.targetKey === 'codingProblemDailyTarget') {
    targetSummary = `Current configured target: <strong>${escapeHtml(String(targets.codingProblemDailyTarget ?? 2))} coding problems / day</strong>`;
  } else if (meta.targetKey === 'monthlySavingsTarget') {
    targetSummary = `Current baseline target: <strong>${escapeHtml(formatCurrency(targets.monthlySavingsTarget ?? 500, general.currencySymbol || '₹', general.currencyCode || 'INR'))} / month</strong> (${escapeHtml(formatCurrency(targets.annualSavingsTarget ?? 6000, general.currencySymbol || '₹', general.currencyCode || 'INR'))} annual baseline — never a cap)`;
  } else if (meta.targetKey === 'dailyStepsTarget') {
    targetSummary = `Current configured targets: <strong>${escapeHtml(String(targets.dailyStepsTarget ?? 8000))} steps</strong> · <strong>${escapeHtml(String(targets.dailyExerciseMinutes ?? 30))} min exercise / day</strong>`;
  } else if (meta.targetKey === 'sleepTargetHours') {
    targetSummary = `Current configured target: <strong>${escapeHtml(String(targets.sleepTargetHours ?? 7.75))} hours / night</strong>`;
  }

  const features = (meta.features || []).map((f) => `
    <li>${icon('checkCircle')}<span>${escapeHtml(f)}</span></li>
  `).join('');

  container.innerHTML = `
    <section class="page-view">
      <div class="card" style="margin-bottom:var(--space-section);">
        <div class="planned-hero">
          <div class="planned-icon">${icon(meta.icon)}</div>
          <div style="flex:1;min-width:0;">
            <div class="row" style="margin-bottom:8px;">
              <span class="badge badge-accent">Phase ${meta.phase}</span>
              <span class="badge badge-neutral">${escapeHtml(meta.groupLabel)}</span>
              <span class="badge badge-warning">Dedicated Workspace Ready</span>
            </div>
            <h1 style="font-size:var(--text-2xl);">${escapeHtml(meta.label)}</h1>
            <p class="text-secondary" style="margin-top:6px;max-width:720px;">${escapeHtml(meta.summary || '')}</p>
            ${targetSummary ? `<div class="alert alert-info" style="margin-top:14px;">${icon('target')}<span>${targetSummary}</span></div>` : ''}
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:var(--space-section);">
        <div class="card-header">
          <div>
            <h2 class="card-title">Planned Capabilities</h2>
            <p class="card-subtitle">Zero fabricated data is shown here while this module awaits Phase ${meta.phase}</p>
          </div>
        </div>
        <ul class="feature-checklist">${features}</ul>
      </div>

      <div class="row">
        <button type="button" class="btn btn-primary" data-go="dashboard">
          ${icon('layoutDashboard')}<span>Back to Dashboard</span>
        </button>
        <button type="button" class="btn btn-secondary" data-go="settings">
          ${icon('settings')}<span>Configure Targets</span>
        </button>
        <button type="button" class="btn btn-secondary" data-go="theme-settings">
          ${icon('palette')}<span>Customize Theme</span>
        </button>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.getAttribute('data-go')));
  });
}
