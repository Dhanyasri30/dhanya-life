import { api } from '../api.js';
import { state, setState } from '../state.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { renderHeader } from '../components/header.js';
import { renderAvatarHtml, hydrateAvatarImages, openAvatarEditorModal } from '../components/avatar.js';

const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
const TIME_ZONES = ['Asia/Kolkata', 'UTC', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney'];
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export function renderSettings(container) {
  let activeTab = 'general';
  const current = state.settings;
  const general = { ...(current?.general || {}) };
  const targets = { ...(current?.targets || {}) };
  const rules = { ...(current?.rules || {}) };
  const notifications = { ...(current?.notifications || {}) };
  let reminders = [];

  const loadReminders = async () => {
    try { reminders = await api.get('/api/reminders'); } catch { reminders = []; }
    if (activeTab === 'reminders') render();
  };

  const render = () => {
    const restSet = new Set((rules.restDaysCsv || '').split(',').map((s) => s.trim()).filter(Boolean));

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Settings</h1>
            <p>Manage time zone, personal daily targets, notifications, and gamification rules.</p>
          </div>
          <div class="row">
            <button type="button" class="btn btn-secondary" id="go-theme-btn">${icon('palette')}<span>Theme Settings</span></button>
            <button type="button" class="btn btn-primary" id="save-settings-btn">${icon('save')}<span>Save Settings</span></button>
          </div>
        </div>

        <div class="card" style="margin-bottom:18px;padding:14px 18px;">
          <div class="row-between">
            <div class="row" style="gap:12px;">
              ${renderAvatarHtml(state.user, { size: 42, fontSize: '0.95rem' })}
              <div>
                <strong style="display:block;font-size:0.94rem;">${escapeHtml(state.user?.displayName || 'Your Profile')}</strong>
                <span class="text-muted" style="font-size:0.78rem;">${escapeHtml(state.user?.email || '')}</span>
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="set-change-pic">${icon('camera')}<span>Change Picture</span></button>
          </div>
        </div>

        <div class="tabs" role="tablist" style="margin-bottom:20px;">
          <button type="button" class="tab-btn${activeTab === 'general' ? ' active' : ''}" data-tab="general" role="tab">General</button>
          <button type="button" class="tab-btn${activeTab === 'targets' ? ' active' : ''}" data-tab="targets" role="tab">Personal Targets</button>
          <button type="button" class="tab-btn${activeTab === 'notifications' ? ' active' : ''}" data-tab="notifications" role="tab">Notifications</button>
          <button type="button" class="tab-btn${activeTab === 'reminders' ? ' active' : ''}" data-tab="reminders" role="tab">Custom Reminders</button>
          <button type="button" class="tab-btn${activeTab === 'rules' ? ' active' : ''}" data-tab="rules" role="tab">Routine &amp; Rewards</button>
        </div>

        <div class="card">
          ${activeTab === 'general' ? `
            <div class="card-header">
              <div>
                <h2 class="card-title">General Preferences</h2>
                <p class="card-subtitle">Initial default time zone is Asia/Kolkata and currency is INR (₹)</p>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="s-tz">Time Zone</label>
                <select class="select" id="s-tz">
                  ${TIME_ZONES.map((z) => `<option value="${z}"${general.timeZone === z ? ' selected' : ''}>${z}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="s-currency">Default Currency</label>
                <select class="select" id="s-currency">
                  ${Object.keys(CURRENCY_SYMBOLS).map((c) => `<option value="${c}"${general.currencyCode === c ? ' selected' : ''}>${c} (${CURRENCY_SYMBOLS[c]})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="s-datefmt">Date Format</label>
                <select class="select" id="s-datefmt">
                  ${['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].map((f) => `<option value="${f}"${general.dateFormat === f ? ' selected' : ''}>${f}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="s-timefmt">Time Format</label>
                <select class="select" id="s-timefmt">
                  <option value="12H"${general.timeFormat === '12H' ? ' selected' : ''}>12-Hour (e.g., 7:30 PM)</option>
                  <option value="24H"${general.timeFormat === '24H' ? ' selected' : ''}>24-Hour (e.g., 19:30)</option>
                </select>
              </div>
            </div>
          ` : ''}

          ${activeTab === 'targets' ? `
            <div class="card-header">
              <div>
                <h2 class="card-title">Personal Targets</h2>
                <p class="card-subtitle">These baseline targets power your Dashboard, Learning, Health &amp; Savings modules. Savings targets are never maximum limits.</p>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="t-water">Daily Water Target (ml)</label>
                <input class="input" id="t-water" type="number" min="250" max="20000" step="100" value="${escapeHtml(targets.waterTargetMl ?? 4000)}">
                <span class="form-hint">Default: 4,000 ml per day</span>
              </div>
              <div class="form-group">
                <label class="form-label" for="t-sleep">Nightly Sleep Target (hours)</label>
                <input class="input" id="t-sleep" type="number" min="3" max="14" step="0.25" value="${escapeHtml(targets.sleepTargetHours ?? 7.75)}">
                <span class="form-hint">College day routine: 10:30 PM – 6:15 AM (7.75 h)</span>
              </div>
              <div class="form-group">
                <label class="form-label" for="t-java">Daily Java Topics Target</label>
                <input class="input" id="t-java" type="number" min="1" max="20" value="${escapeHtml(targets.javaTopicDailyTarget ?? 2)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="t-coding">Daily Coding Problems Target</label>
                <input class="input" id="t-coding" type="number" min="1" max="50" value="${escapeHtml(targets.codingProblemDailyTarget ?? 2)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="t-msavings">Monthly Savings Target (${escapeHtml(general.currencySymbol || '₹')})</label>
                <input class="input" id="t-msavings" type="number" min="0" step="50" value="${escapeHtml(targets.monthlySavingsTarget ?? 500)}">
                <span class="form-hint">Baseline target only — you can always save more!</span>
              </div>
              <div class="form-group">
                <label class="form-label" for="t-ysavings">Annual Savings Target (${escapeHtml(general.currencySymbol || '₹')})</label>
                <input class="input" id="t-ysavings" type="number" min="0" step="100" value="${escapeHtml(targets.annualSavingsTarget ?? 6000)}">
                <span class="form-hint">Baseline goal only — yearly total sums all actual deposits</span>
              </div>
              <div class="form-group">
                <label class="form-label" for="t-steps">Daily Steps Target</label>
                <input class="input" id="t-steps" type="number" min="500" max="100000" step="500" value="${escapeHtml(targets.dailyStepsTarget ?? 8000)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="t-exercise">Daily Exercise Target (minutes)</label>
                <input class="input" id="t-exercise" type="number" min="5" max="480" step="5" value="${escapeHtml(targets.dailyExerciseMinutes ?? 30)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="t-weight">Target Weight (kg, optional)</label>
                <input class="input" id="t-weight" type="number" min="20" max="350" step="0.1" value="${escapeHtml(targets.targetWeightKg ?? '')}" placeholder="Leave blank if unset">
              </div>
            </div>
          ` : ''}

          ${activeTab === 'notifications' ? `
            <div class="card-header">
              <div>
                <h2 class="card-title">Notification Preferences</h2>
                <p class="card-subtitle">Control reminders and quiet hours (quiet hours match your 10:30 PM – 6:15 AM sleep window)</p>
              </div>
            </div>
            <div>
              ${[
                ['routineReminders', 'Routine Reminders', 'Optional cues before scheduled routine blocks'],
                ['waterReminders', 'Water Intake Reminders', 'Periodic hydration reminders during the day'],
                ['nightlyReviewReminder', 'Nightly Task Review', 'Reminder around 9:40 PM to finalize task statuses'],
                ['learningReminders', 'Java & Coding Reminders', 'Stay consistent with your evening study session'],
                ['savingsReminders', 'Monthly Savings Check-in', 'Gentle monthly reminder to log real deposits'],
                ['streakAlerts', 'Streak Protection Alerts', 'Alerts before a streak expires or uses a grace day'],
                ['dailyQuoteAlert', 'Daily Motivation Quote', 'Surface the daily curated quote each morning'],
                ['emailDigest', 'Weekly Summary Digest', 'Receive a summary once digest mail is configured']
              ].map(([key, title, desc]) => `
                <div class="toggle-row">
                  <div class="toggle-info"><strong>${title}</strong><span>${desc}</span></div>
                  <label class="switch">
                    <input type="checkbox" data-notif="${key}" ${notifications[key] ? 'checked' : ''}>
                    <span class="switch-slider"></span>
                  </label>
                </div>
              `).join('')}
            </div>
            <div class="divider"></div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="n-qstart">Quiet Hours Start</label>
                <input class="input" id="n-qstart" type="time" value="${escapeHtml(notifications.quietHoursStart || '22:30')}">
              </div>
              <div class="form-group">
                <label class="form-label" for="n-qend">Quiet Hours End</label>
                <input class="input" id="n-qend" type="time" value="${escapeHtml(notifications.quietHoursEnd || '06:15')}">
              </div>
            </div>
          ` : ''}

          ${activeTab === 'reminders' ? `
            <div class="card-header">
              <div>
                <h2 class="card-title">Custom Reminders (${reminders.length})</h2>
                <p class="card-subtitle">Create, edit, toggle, or delete personal reminders and notification rules.</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="rem-add-btn">${icon('plus')}<span>New Reminder</span></button>
            </div>
            ${reminders.length ? `
              <div class="kv-list">
                ${reminders.map((r) => `
                  <div class="kv-row has-hover-actions">
                    <div>
                      <div class="row" style="gap:8px;">
                        <span class="badge badge-accent font-mono">${escapeHtml(r.reminderTime)}</span>
                        <strong>${escapeHtml(r.title)}</strong>
                        <span class="badge badge-neutral">${escapeHtml(r.repeatRule)}</span>
                        <span class="badge badge-neutral">${escapeHtml(r.category)}</span>
                      </div>
                      ${r.notes ? `<div class="text-secondary" style="font-size:0.8rem;margin-top:3px;">${escapeHtml(r.notes)}</div>` : ''}
                    </div>
                    <div class="item-actions">
                      <label class="switch" title="Enable/Disable">
                        <input type="checkbox" data-rem-toggle="${r.id}" ${r.enabled ? 'checked' : ''}>
                        <span class="switch-slider"></span>
                      </label>
                      <button type="button" class="btn-icon" data-rem-edit="${r.id}" title="Edit reminder">${icon('edit')}</button>
                      <button type="button" class="btn-icon btn-icon-danger" data-rem-del="${r.id}" title="Delete reminder">${icon('trash')}</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="empty-state">${icon('bell')}<strong>No custom reminders yet</strong><p>Add reminders for hydration, evening Java study, nightly review, or savings check-ins.</p></div>`}
          ` : ''}

          ${activeTab === 'rules' ? `
            <div class="card-header">
              <div>
                <h2 class="card-title">Routine, Streak &amp; Reward Rules</h2>
                <p class="card-subtitle">Configure stars per milestone, XP multiplier, nightly review time, and rest/grace days</p>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="r-review">Nightly Review Time</label>
                <input class="input" id="r-review" type="time" value="${escapeHtml(rules.nightlyReviewTime || '21:40')}">
              </div>
              <div class="form-group">
                <label class="form-label" for="r-grace">Grace Days per Month</label>
                <input class="input" id="r-grace" type="number" min="0" max="10" value="${escapeHtml(rules.graceDaysPerMonth ?? 2)}">
              </div>
              <div class="form-group full">
                <span class="form-label">Scheduled Rest Days (won’t break streaks)</span>
                <div class="chip-row">
                  ${DAYS.map((d) => `<button type="button" class="chip-toggle${restSet.has(d) ? ' active' : ''}" data-rest-day="${d}">${d}</button>`).join('')}
                </div>
              </div>
              <div class="form-group">
                <label class="form-label" for="r-task">Stars per Completed Task</label>
                <input class="input" id="r-task" type="number" min="0" max="500" value="${escapeHtml(rules.starsPerTask ?? 5)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="r-alltasks">All Planned Tasks Bonus Stars</label>
                <input class="input" id="r-alltasks" type="number" min="0" max="500" value="${escapeHtml(rules.starsAllTasksBonus ?? 10)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="r-java">Stars for 2 Java Topics</label>
                <input class="input" id="r-java" type="number" min="0" max="500" value="${escapeHtml(rules.starsPerJavaPair ?? 10)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="r-coding">Stars for 2 Coding Problems</label>
                <input class="input" id="r-coding" type="number" min="0" max="500" value="${escapeHtml(rules.starsPerCodingPair ?? 10)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="r-dailyrev">Stars for Daily Review</label>
                <input class="input" id="r-dailyrev" type="number" min="0" max="500" value="${escapeHtml(rules.starsPerDailyReview ?? 5)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="r-health">Stars for Health Target</label>
                <input class="input" id="r-health" type="number" min="0" max="500" value="${escapeHtml(rules.starsPerHealthTarget ?? 5)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="r-savings">Stars for Monthly Savings Target</label>
                <input class="input" id="r-savings" type="number" min="0" max="1000" value="${escapeHtml(rules.starsMonthlySavings ?? 20)}">
              </div>
              <div class="form-group">
                <label class="form-label" for="r-xp">XP Per Level Step</label>
                <input class="input" id="r-xp" type="number" min="10" max="10000" step="10" value="${escapeHtml(rules.xpLevelMultiplier ?? 100)}">
              </div>
            </div>
          ` : ''}
        </div>
      </section>
    `;

    const captureCurrentTab = () => {
      if (activeTab === 'general') {
        general.timeZone = document.getElementById('s-tz').value;
        general.currencyCode = document.getElementById('s-currency').value;
        general.currencySymbol = CURRENCY_SYMBOLS[general.currencyCode] || '₹';
        general.dateFormat = document.getElementById('s-datefmt').value;
        general.timeFormat = document.getElementById('s-timefmt').value;
      } else if (activeTab === 'targets') {
        targets.waterTargetMl = Number(document.getElementById('t-water').value);
        targets.sleepTargetHours = Number(document.getElementById('t-sleep').value);
        targets.javaTopicDailyTarget = Number(document.getElementById('t-java').value);
        targets.codingProblemDailyTarget = Number(document.getElementById('t-coding').value);
        targets.monthlySavingsTarget = Number(document.getElementById('t-msavings').value);
        targets.annualSavingsTarget = Number(document.getElementById('t-ysavings').value);
        targets.dailyStepsTarget = Number(document.getElementById('t-steps').value);
        targets.dailyExerciseMinutes = Number(document.getElementById('t-exercise').value);
        const w = document.getElementById('t-weight').value;
        targets.targetWeightKg = w === '' ? null : Number(w);
      } else if (activeTab === 'notifications') {
        container.querySelectorAll('[data-notif]').forEach((chk) => {
          notifications[chk.getAttribute('data-notif')] = chk.checked;
        });
        notifications.quietHoursStart = document.getElementById('n-qstart').value;
        notifications.quietHoursEnd = document.getElementById('n-qend').value;
      } else if (activeTab === 'rules') {
        rules.nightlyReviewTime = document.getElementById('r-review').value;
        rules.graceDaysPerMonth = Number(document.getElementById('r-grace').value);
        rules.starsPerTask = Number(document.getElementById('r-task').value);
        rules.starsAllTasksBonus = Number(document.getElementById('r-alltasks').value);
        rules.starsPerJavaPair = Number(document.getElementById('r-java').value);
        rules.starsPerCodingPair = Number(document.getElementById('r-coding').value);
        rules.starsPerDailyReview = Number(document.getElementById('r-dailyrev').value);
        rules.starsPerHealthTarget = Number(document.getElementById('r-health').value);
        rules.starsMonthlySavings = Number(document.getElementById('r-savings').value);
        rules.xpLevelMultiplier = Number(document.getElementById('r-xp').value);
      }
    };

    hydrateAvatarImages(container);
    document.getElementById('set-change-pic')?.addEventListener('click', () => {
      openAvatarEditorModal(() => { renderHeader(); render(); });
    });

    container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        captureCurrentTab();
        activeTab = btn.getAttribute('data-tab');
        if (activeTab === 'reminders') loadReminders();
        render();
      });
    });

    const openRemModal = (existing = null) => {
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop" id="rem-bg"><div class="modal-dialog">
        <div class="modal-header"><h3>${existing ? 'Edit Reminder' : 'New Custom Reminder'}</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="rem-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Title *</label><input class="input" id="rm-title" required maxlength="160" value="${escapeHtml(existing?.title || '')}"></div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Time *</label><input class="input" id="rm-time" type="time" required value="${escapeHtml(existing?.reminderTime || '09:00')}"></div>
            <div class="form-group"><label class="form-label">Repeat</label><select class="select" id="rm-rep">${['DAILY','WEEKDAYS','WEEKENDS','WEEKLY','MONTHLY','ONCE'].map((rp) => `<option value="${rp}"${(existing?.repeatRule || 'DAILY') === rp ? ' selected' : ''}>${rp}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label">Category</label><input class="input" id="rm-cat" maxlength="40" value="${escapeHtml(existing?.category || 'General')}"></div>
          </div>
          <div class="form-group"><label class="form-label">Notes</label><input class="input" id="rm-notes" maxlength="400" value="${escapeHtml(existing?.notes || '')}"></div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Create Reminder'}</button></div>
        </form>
      </div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#rem-bg')?.addEventListener('click', (e) => { if (e.target.id === 'rem-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
      root.querySelector('#rem-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          title: root.querySelector('#rm-title').value.trim(),
          reminderTime: root.querySelector('#rm-time').value,
          repeatRule: root.querySelector('#rm-rep').value,
          category: root.querySelector('#rm-cat').value.trim() || 'General',
          enabled: existing ? existing.enabled : true,
          notes: root.querySelector('#rm-notes').value.trim()
        };
        try {
          if (existing) await api.put(`/api/reminders/${existing.id}`, payload);
          else await api.post('/api/reminders', payload);
          showToast(existing ? 'Reminder updated!' : 'Reminder created!', 'success');
          close();
          await loadReminders();
        } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
      });
    };
    container.querySelector('#rem-add-btn')?.addEventListener('click', () => openRemModal(null));
    container.querySelectorAll('[data-rem-edit]').forEach((b) => b.addEventListener('click', () => {
      const r = reminders.find((x) => x.id === b.getAttribute('data-rem-edit'));
      if (r) openRemModal(r);
    }));
    container.querySelectorAll('[data-rem-toggle]').forEach((chk) => chk.addEventListener('change', async () => {
      const r = reminders.find((x) => x.id === chk.getAttribute('data-rem-toggle'));
      if (!r) return;
      try {
        await api.put(`/api/reminders/${r.id}`, { ...r, enabled: chk.checked });
        await loadReminders();
      } catch (err) { showToast(err.message || 'Toggle failed.', 'error'); }
    }));
    container.querySelectorAll('[data-rem-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Reminder', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/reminders/${b.getAttribute('data-rem-del')}`);
        showToast('Reminder deleted.', 'success');
        await loadReminders();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));

    container.querySelectorAll('[data-rest-day]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const d = chip.getAttribute('data-rest-day');
        const set = new Set((rules.restDaysCsv || '').split(',').map((s) => s.trim()).filter(Boolean));
        if (set.has(d)) set.delete(d); else set.add(d);
        rules.restDaysCsv = Array.from(set).join(',');
        chip.classList.toggle('active');
      });
    });

    document.getElementById('go-theme-btn')?.addEventListener('click', () => navigate('theme-settings'));

    document.getElementById('save-settings-btn')?.addEventListener('click', async (e) => {
      captureCurrentTab();
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span><span>Saving...</span>';
      try {
        const updated = await api.put('/api/settings', {
          general,
          theme: state.settings.theme,
          targets,
          rules,
          notifications
        });
        setState({ settings: updated });
        renderHeader();
        showToast('Settings saved successfully!', 'success');
      } catch (err) {
        showToast(err.message || 'Could not save settings. Please check your values.', 'error');
      } finally {
        btn.disabled = false;
        btn.innerHTML = `${icon('save')}<span>Save Settings</span>`;
      }
    });
  };

  render();
}
