import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso } from '../utils/date-helpers.js';

const MOODS = ['GREAT', 'GOOD', 'OKAY', 'TIRED', 'STRESSED', 'LOW'];
const MEALS = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];

export async function renderHealth(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  const stepsTarget = state.settings?.targets?.dailyStepsTarget ?? 8000;
  const exTarget = state.settings?.targets?.dailyExerciseMinutes ?? 30;

  let activeTab = 'fitness'; // fitness | nutrition | mood
  let fitnessLogs = [];
  let mealLogs = [];
  let moodLogs = [];

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Loading Health &amp; Wellness...</p></div></div>`;

  const load = async () => {
    try {
      const [fit, meals, moods] = await Promise.all([
        api.get('/api/health/fitness'),
        api.get('/api/health/nutrition'),
        api.get('/api/health/mood')
      ]);
      fitnessLogs = fit;
      mealLogs = meals;
      moodLogs = moods;
      render();
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load health data.')}</span></div>`;
    }
  };

  const render = () => {
    const todayFit = fitnessLogs.filter((f) => f.logDate === today);
    const todaySteps = todayFit.reduce((acc, f) => acc + f.steps, 0);
    const todayEx = todayFit.reduce((acc, f) => acc + Math.max(f.durationMinutes, f.walkingMinutes), 0);
    const todayMood = moodLogs.find((m) => m.logDate === today);

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Health &amp; Fitness</h1>
            <p>Track workouts, steps, daily meals, and mood. Personal tracking only — not a medical diagnosis system.</p>
          </div>
          <div class="tabs">
            <button type="button" class="tab-btn${activeTab === 'fitness' ? ' active' : ''}" data-htab="fitness">Fitness</button>
            <button type="button" class="tab-btn${activeTab === 'nutrition' ? ' active' : ''}" data-htab="nutrition">Nutrition</button>
            <button type="button" class="tab-btn${activeTab === 'mood' ? ' active' : ''}" data-htab="mood">Mood</button>
          </div>
        </div>

        <div class="grid grid-3" style="margin-bottom:18px;">
          <article class="stat-card"><div class="stat-label">Steps Today</div><div class="stat-value">${todaySteps.toLocaleString()} / ${stepsTarget.toLocaleString()}</div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, Math.round(todaySteps / Math.max(1, stepsTarget) * 100))}%;"></div></div></article>
          <article class="stat-card"><div class="stat-label">Exercise Today</div><div class="stat-value">${todayEx} / ${exTarget} min</div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, Math.round(todayEx / Math.max(1, exTarget) * 100))}%;"></div></div></article>
          <article class="stat-card"><div class="stat-label">Today’s Mood</div><div class="stat-value">${escapeHtml(todayMood?.mood || 'Not set')}</div><div class="stat-foot">${today}</div></article>
        </div>

        ${activeTab === 'fitness' ? `
          <div class="card" style="margin-bottom:18px;">
            <h2 class="card-title" style="margin-bottom:14px;">Log Fitness Activity</h2>
            <form id="fit-form" class="form-grid">
              <div class="form-group"><label class="form-label">Date</label><input class="input" id="f-date" type="date" required value="${today}"></div>
              <div class="form-group"><label class="form-label">Exercise Type</label><input class="input" id="f-type" required maxlength="100" value="Walking" placeholder="Walking, Running, Gym, Yoga..."></div>
              <div class="form-group"><label class="form-label">Steps</label><input class="input" id="f-steps" type="number" min="0" max="200000" value="0"></div>
              <div class="form-group"><label class="form-label">Walking Minutes</label><input class="input" id="f-walk" type="number" min="0" max="1440" value="0"></div>
              <div class="form-group"><label class="form-label">Exercise Duration (min)</label><input class="input" id="f-dur" type="number" min="0" max="1440" value="30"></div>
              <div class="form-group"><label class="form-label">Notes</label><input class="input" id="f-notes" maxlength="500" placeholder="How did it feel?"></div>
              <div class="form-group full" style="align-items:flex-end;"><button type="submit" class="btn btn-primary">${icon('plus')}<span>Save Fitness Log</span></button></div>
            </form>
          </div>
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Fitness History (${fitnessLogs.length})</h2>
            ${fitnessLogs.length ? `
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th>Date</th><th>Activity</th><th>Steps</th><th>Walk</th><th>Duration</th><th>Notes</th><th></th></tr></thead>
                <tbody>${fitnessLogs.map((f) => `
                  <tr>
                    <td class="font-mono">${f.logDate}</td><td><strong>${escapeHtml(f.exerciseType)}</strong></td>
                    <td>${f.steps.toLocaleString()}</td><td>${f.walkingMinutes}m</td><td>${f.durationMinutes}m</td>
                    <td style="white-space:normal;max-width:220px;">${escapeHtml(f.notes || '—')}</td>
                    <td>
                      <div class="item-actions">
                        <button type="button" class="btn-icon" data-edit-fit="${f.id}" title="Edit">${icon('edit')}</button>
                        <button type="button" class="btn-icon btn-icon-danger" data-del-fit="${f.id}" title="Delete">${icon('trash')}</button>
                      </div>
                    </td>
                  </tr>`).join('')}
                </tbody>
              </table></div>
            ` : `<div class="empty-state">${icon('heartPulse')}<strong>No fitness logs recorded yet</strong></div>`}
          </div>
        ` : ''}

        ${activeTab === 'nutrition' ? `
          <div class="card" style="margin-bottom:18px;">
            <h2 class="card-title" style="margin-bottom:14px;">Log Meal</h2>
            <form id="meal-form" class="form-grid">
              <div class="form-group"><label class="form-label">Date</label><input class="input" id="m-date" type="date" required value="${today}"></div>
              <div class="form-group"><label class="form-label">Meal Type</label><select class="select" id="m-type">${MEALS.map((m) => `<option value="${m}">${m}</option>`).join('')}</select></div>
              <div class="form-group full"><label class="form-label">Food Description</label><input class="input" id="m-desc" required maxlength="500" placeholder="e.g., Idli, sambar, boiled egg"></div>
              <div class="form-group"><label class="form-label">Calories (optional)</label><input class="input" id="m-cal" type="number" min="0" max="10000" placeholder="e.g., 450"></div>
              <div class="form-group"><label class="form-label">Notes (optional)</label><input class="input" id="m-notes" maxlength="300"></div>
              <div class="form-group full" style="align-items:flex-end;"><button type="submit" class="btn btn-primary">${icon('plus')}<span>Log Meal</span></button></div>
            </form>
          </div>
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Nutrition History (${mealLogs.length})</h2>
            ${mealLogs.length ? `
              <div class="kv-list">${mealLogs.map((m) => `
                <div class="kv-row">
                  <div>
                    <div class="row" style="gap:8px;"><span class="badge badge-accent">${m.mealType}</span><span class="font-mono text-muted" style="font-size:0.78rem;">${m.logDate}</span>${m.calories ? `<span class="badge badge-neutral">${m.calories} kcal</span>` : ''}</div>
                    <div style="margin-top:4px;">${escapeHtml(m.description)}</div>
                  </div>
                  <div class="item-actions">
                    <button type="button" class="btn-icon" data-edit-meal="${m.id}" title="Edit">${icon('edit')}</button>
                    <button type="button" class="btn-icon btn-icon-danger" data-del-meal="${m.id}" title="Delete">${icon('trash')}</button>
                  </div>
                </div>`).join('')}
              </div>
            ` : `<div class="empty-state">${icon('info')}<strong>No meals logged yet</strong></div>`}
          </div>
        ` : ''}

        ${activeTab === 'mood' ? `
          <div class="card" style="margin-bottom:18px;">
            <h2 class="card-title" style="margin-bottom:14px;">Daily Mood Check-In</h2>
            <form id="mood-form" class="stack" style="gap:12px;">
              <div class="form-grid">
                <div class="form-group"><label class="form-label">Date</label><input class="input" id="md-date" type="date" required value="${today}"></div>
                <div class="form-group"><label class="form-label">Mood</label><select class="select" id="md-val">${MOODS.map((m) => `<option value="${m}"${todayMood?.mood === m ? ' selected' : ''}>${m}</option>`).join('')}</select></div>
              </div>
              <div class="form-group"><label class="form-label">Notes</label><textarea class="textarea" id="md-notes" maxlength="500" placeholder="What affected your energy or mood today?">${escapeHtml(todayMood?.notes || '')}</textarea></div>
              <div class="row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">${icon('save')}<span>Save Mood</span></button></div>
            </form>
          </div>
          <div class="card">
            <h2 class="card-title" style="margin-bottom:12px;">Mood History (${moodLogs.length})</h2>
            ${moodLogs.length ? `
              <div class="kv-list">${moodLogs.map((m) => `
                <div class="kv-row">
                  <div>
                    <div class="row" style="gap:8px;"><span class="badge badge-accent">${m.mood}</span><span class="font-mono text-muted" style="font-size:0.78rem;">${m.logDate}</span></div>
                    ${m.notes ? `<div class="text-secondary" style="font-size:0.84rem;margin-top:3px;">${escapeHtml(m.notes)}</div>` : ''}
                  </div>
                  <div class="item-actions">
                    <button type="button" class="btn-icon" data-edit-mood="${m.id}" title="Edit">${icon('edit')}</button>
                    <button type="button" class="btn-icon btn-icon-danger" data-del-mood="${m.id}" title="Delete">${icon('trash')}</button>
                  </div>
                </div>`).join('')}
              </div>
            ` : `<div class="empty-state">${icon('sparkles')}<strong>No mood entries recorded yet</strong></div>`}
          </div>
        ` : ''}
      </section>
    `;

    container.querySelectorAll('[data-htab]').forEach((b) => b.addEventListener('click', () => { activeTab = b.getAttribute('data-htab'); render(); }));

    container.querySelector('#fit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/api/health/fitness', {
          logDate: container.querySelector('#f-date').value,
          exerciseType: container.querySelector('#f-type').value.trim(),
          steps: Number(container.querySelector('#f-steps').value || 0),
          walkingMinutes: Number(container.querySelector('#f-walk').value || 0),
          durationMinutes: Number(container.querySelector('#f-dur').value || 0),
          notes: container.querySelector('#f-notes').value.trim()
        });
        showToast('Fitness log saved!', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
    container.querySelectorAll('[data-edit-fit]').forEach((b) => b.addEventListener('click', () => {
      const f = fitnessLogs.find((x) => x.id === b.getAttribute('data-edit-fit'));
      if (!f) return;
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop" id="fe-bg"><div class="modal-dialog"><div class="modal-header"><h3>Edit Fitness Log</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="fe-form" class="form-grid">
          <div class="form-group"><label class="form-label">Date</label><input class="input" id="fe-date" type="date" required value="${f.logDate}"></div>
          <div class="form-group"><label class="form-label">Exercise Type</label><input class="input" id="fe-type" required maxlength="100" value="${escapeHtml(f.exerciseType)}"></div>
          <div class="form-group"><label class="form-label">Steps</label><input class="input" id="fe-steps" type="number" min="0" value="${f.steps}"></div>
          <div class="form-group"><label class="form-label">Walking (min)</label><input class="input" id="fe-walk" type="number" min="0" value="${f.walkingMinutes}"></div>
          <div class="form-group"><label class="form-label">Duration (min)</label><input class="input" id="fe-dur" type="number" min="0" value="${f.durationMinutes}"></div>
          <div class="form-group"><label class="form-label">Notes</label><input class="input" id="fe-notes" maxlength="500" value="${escapeHtml(f.notes || '')}"></div>
          <div class="modal-footer full"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form></div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#fe-bg')?.addEventListener('click', (e) => { if (e.target.id === 'fe-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
      root.querySelector('#fe-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.put(`/api/health/fitness/${f.id}`, {
            logDate: root.querySelector('#fe-date').value,
            exerciseType: root.querySelector('#fe-type').value.trim(),
            steps: Number(root.querySelector('#fe-steps').value || 0),
            walkingMinutes: Number(root.querySelector('#fe-walk').value || 0),
            durationMinutes: Number(root.querySelector('#fe-dur').value || 0),
            notes: root.querySelector('#fe-notes').value.trim()
          });
          showToast('Fitness log updated!', 'success'); close(); await load();
        } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
      });
    }));
    container.querySelectorAll('[data-del-fit]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Fitness Log', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/health/fitness/${b.getAttribute('data-del-fit')}`);
        showToast('Fitness log moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));

    container.querySelector('#meal-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const cal = container.querySelector('#m-cal').value;
      try {
        await api.post('/api/health/nutrition', {
          logDate: container.querySelector('#m-date').value,
          mealType: container.querySelector('#m-type').value,
          description: container.querySelector('#m-desc').value.trim(),
          calories: cal === '' ? null : Number(cal),
          notes: container.querySelector('#m-notes').value.trim()
        });
        showToast('Meal logged!', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
    container.querySelectorAll('[data-edit-meal]').forEach((b) => b.addEventListener('click', () => {
      const m = mealLogs.find((x) => x.id === b.getAttribute('data-edit-meal'));
      if (!m) return;
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop" id="me-bg"><div class="modal-dialog"><div class="modal-header"><h3>Edit Meal</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="me-form" class="form-grid">
          <div class="form-group"><label class="form-label">Date</label><input class="input" id="me-date" type="date" required value="${m.logDate}"></div>
          <div class="form-group"><label class="form-label">Meal Type</label><select class="select" id="me-type">${MEALS.map((mt) => `<option value="${mt}"${m.mealType === mt ? ' selected' : ''}>${mt}</option>`).join('')}</select></div>
          <div class="form-group full"><label class="form-label">Description</label><input class="input" id="me-desc" required maxlength="500" value="${escapeHtml(m.description)}"></div>
          <div class="form-group"><label class="form-label">Calories</label><input class="input" id="me-cal" type="number" min="0" value="${m.calories ?? ''}"></div>
          <div class="form-group"><label class="form-label">Notes</label><input class="input" id="me-notes" maxlength="300" value="${escapeHtml(m.notes || '')}"></div>
          <div class="modal-footer full"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form></div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#me-bg')?.addEventListener('click', (e) => { if (e.target.id === 'me-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
      root.querySelector('#me-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const cal = root.querySelector('#me-cal').value;
        try {
          await api.put(`/api/health/nutrition/${m.id}`, {
            logDate: root.querySelector('#me-date').value,
            mealType: root.querySelector('#me-type').value,
            description: root.querySelector('#me-desc').value.trim(),
            calories: cal === '' ? null : Number(cal),
            notes: root.querySelector('#me-notes').value.trim()
          });
          showToast('Meal updated!', 'success'); close(); await load();
        } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
      });
    }));
    container.querySelectorAll('[data-del-meal]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Meal Entry', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/health/nutrition/${b.getAttribute('data-del-meal')}`);
        showToast('Meal moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));

    container.querySelector('#mood-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/api/health/mood', {
          logDate: container.querySelector('#md-date').value,
          mood: container.querySelector('#md-val').value,
          notes: container.querySelector('#md-notes').value.trim()
        });
        showToast('Mood saved!', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
    container.querySelectorAll('[data-edit-mood]').forEach((b) => b.addEventListener('click', () => {
      const m = moodLogs.find((x) => x.id === b.getAttribute('data-edit-mood'));
      if (!m) return;
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop" id="mde-bg"><div class="modal-dialog"><div class="modal-header"><h3>Edit Mood Record</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="mde-form" class="stack" style="gap:12px;">
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Date</label><input class="input" id="mde-date" type="date" required value="${m.logDate}"></div>
            <div class="form-group"><label class="form-label">Mood</label><select class="select" id="mde-val">${MOODS.map((md) => `<option value="${md}"${m.mood === md ? ' selected' : ''}>${md}</option>`).join('')}</select></div>
          </div>
          <div class="form-group"><label class="form-label">Notes</label><textarea class="textarea" id="mde-notes" maxlength="500">${escapeHtml(m.notes || '')}</textarea></div>
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
        </form></div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#mde-bg')?.addEventListener('click', (e) => { if (e.target.id === 'mde-bg') close(); });
      root.querySelectorAll('[data-close]').forEach((c) => c.addEventListener('click', close));
      root.querySelector('#mde-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.post('/api/health/mood', {
            logDate: root.querySelector('#mde-date').value,
            mood: root.querySelector('#mde-val').value,
            notes: root.querySelector('#mde-notes').value.trim()
          });
          showToast('Mood updated!', 'success'); close(); await load();
        } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
      });
    }));
    container.querySelectorAll('[data-del-mood]').forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Mood Record', message: 'Are you sure you want to delete this item?' }))) return;
      try {
        await api.delete(`/api/health/mood/${b.getAttribute('data-del-mood')}`);
        showToast('Mood record moved to Recently Deleted.', 'success');
        await load();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  await load();
}
