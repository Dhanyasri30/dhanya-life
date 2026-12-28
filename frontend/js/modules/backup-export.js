import { api } from '../api.js';
import { navigate } from '../router.js';
import { icon } from '../utils/icons.js';
import { showToast } from '../utils/toast.js';

export function renderBackupExport(container) {
  container.innerHTML = `
    <section class="page-view">
      <div class="page-header">
        <div>
          <h1>Backup &amp; Export</h1>
          <p>Download a complete JSON snapshot of your DHANYA account data anytime.</p>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Export Personal Data (JSON)</h2>
              <p class="card-subtitle">Includes profile, preferences, targets, theme settings, and notifications</p>
            </div>
            <span class="badge badge-success">Available</span>
          </div>
          <p class="text-secondary" style="font-size:0.88rem;margin-bottom:18px;">
            As future phases launch (tasks, routines, Java learning logs, health trackers, finances, savings deposits, journal entries), they will automatically be included in this export.
          </p>
          <button type="button" class="btn btn-primary" id="export-json-btn">
            ${icon('download')}<span>Download JSON Backup</span>
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Privacy &amp; Data Isolation</h2>
              <p class="card-subtitle">How DHANYA protects your personal records</p>
            </div>
            ${icon('shield')}
          </div>
          <div class="kv-list">
            <div class="kv-row">
              <span class="kv-key">Password Storage</span>
              <span class="kv-val">BCrypt (cost 12)</span>
            </div>
            <div class="kv-row">
              <span class="kv-key">API Authentication</span>
              <span class="kv-val">Signed JWT Bearer Token</span>
            </div>
            <div class="kv-row">
              <span class="kv-key">Data Scoping</span>
              <span class="kv-val">Strict Owner UUID Isolation</span>
            </div>
            <div class="kv-row">
              <span class="kv-key">Account Deletion</span>
              <span class="kv-val"><button type="button" class="btn btn-secondary btn-sm" id="go-profile-del">Manage in Profile</button></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('go-profile-del')?.addEventListener('click', () => navigate('profile'));

  document.getElementById('export-json-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span><span>Preparing backup...</span>';
    try {
      const data = await api.get('/api/export/me');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dhanya-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Backup JSON downloaded!', 'success');
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `${icon('download')}<span>Download JSON Backup</span>`;
    }
  });
}
