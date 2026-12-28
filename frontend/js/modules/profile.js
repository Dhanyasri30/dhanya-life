import { api, setToken } from '../api.js';
import { state, setState } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatDateTime, initials } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { renderHeader } from '../components/header.js';
import { openPasswordConfirmModal } from '../components/modal.js';
import { renderAvatarHtml, hydrateAvatarImages, openAvatarEditorModal } from '../components/avatar.js';

export function renderProfile(container) {
  const user = state.user || {};
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const tf = state.settings?.general?.timeFormat || '12H';

  container.innerHTML = `
    <section class="page-view">
      <div class="page-header">
        <div>
          <h1>Profile</h1>
          <p>Manage your identity, 2027 mission statement, password, and account security.</p>
        </div>
      </div>

      <div class="grid grid-2" style="align-items:start;">
        <div class="card">
          <div class="card-header">
            <div class="row" style="gap:14px;">
              <button type="button" id="profile-avatar-btn" title="Change profile picture" style="background:none;border:0;padding:0;cursor:pointer;position:relative;">
                ${renderAvatarHtml(user, { size: 64, fontSize: '1.35rem' })}
                <span style="position:absolute;bottom:0;right:0;width:22px;height:22px;border-radius:50%;background:var(--accent);color:var(--accent-contrast);display:grid;place-items:center;border:2px solid var(--bg-surface);">${icon('camera')}</span>
              </button>
              <div>
                <h2 class="card-title">${escapeHtml(user.displayName || '')}</h2>
                <p class="card-subtitle">${escapeHtml(user.email || '')}</p>
                <button type="button" class="btn btn-ghost btn-sm" id="profile-change-pic-btn" style="padding:0;height:auto;margin-top:4px;font-size:0.78rem;color:var(--accent);">Change Picture</button>
              </div>
            </div>
            <span class="badge badge-accent">${escapeHtml(user.role === 'ROLE_USER' ? 'Member' : (user.role || 'Member'))}</span>
          </div>

          <form id="profile-form" class="stack" novalidate>
            <div class="form-group">
              <label class="form-label" for="p-name">Display Name</label>
              <input class="input" id="p-name" type="text" required minlength="2" maxlength="100" value="${escapeHtml(user.displayName || '')}">
              <div class="form-error" id="err-p-name"></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="p-email">Email Address</label>
              <input class="input" id="p-email" type="email" required value="${escapeHtml(user.email || '')}">
              <div class="form-error" id="err-p-email"></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="p-bio">Bio</label>
              <textarea class="textarea" id="p-bio" maxlength="500" placeholder="A brief note about yourself...">${escapeHtml(user.bio || '')}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label" for="p-mission">My 2027 Mission</label>
              <textarea class="textarea" id="p-mission" maxlength="500" placeholder="What do you want to achieve across 2027?">${escapeHtml(user.mission2027 || '')}</textarea>
              <span class="form-hint">Displayed on your Dashboard command center.</span>
            </div>
            <div class="row" style="justify-content:flex-end;">
              <button type="submit" class="btn btn-primary" id="profile-save-btn">${icon('save')}<span>Save Profile</span></button>
            </div>
          </form>
        </div>

        <div class="stack">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Change Password</h2>
                <p class="card-subtitle">Passwords are hashed securely with BCrypt</p>
              </div>
              ${icon('lock')}
            </div>
            <form id="password-form" class="stack" novalidate>
              <div class="form-group">
                <label class="form-label" for="pw-current">Current Password</label>
                <input class="input" id="pw-current" type="password" autocomplete="current-password" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="pw-new">New Password</label>
                <input class="input" id="pw-new" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters">
              </div>
              <div class="form-group">
                <label class="form-label" for="pw-confirm">Confirm New Password</label>
                <input class="input" id="pw-confirm" type="password" autocomplete="new-password" required>
              </div>
              <div id="pw-error" class="alert alert-error hidden"></div>
              <div class="row" style="justify-content:flex-end;">
                <button type="submit" class="btn btn-secondary" id="pw-save-btn">Update Password</button>
              </div>
            </form>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Account Information</h2>
                <p class="card-subtitle">Audit &amp; session metadata</p>
              </div>
            </div>
            <div class="kv-list">
              <div class="kv-row">
                <span class="kv-key">Member Since</span>
                <span class="kv-val">${escapeHtml(formatDateTime(user.createdAt, tz, tf))}</span>
              </div>
              <div class="kv-row">
                <span class="kv-key">Last Sign-In</span>
                <span class="kv-val">${escapeHtml(formatDateTime(user.lastLoginAt, tz, tf))}</span>
              </div>
              <div class="kv-row">
                <span class="kv-key">Account ID</span>
                <span class="kv-val font-mono" style="font-size:0.75rem;">${escapeHtml(user.id || '')}</span>
              </div>
            </div>
          </div>

          <div class="card" style="border-color:rgba(239,68,68,0.3);">
            <div class="card-header">
              <div>
                <h2 class="card-title" style="color:var(--status-danger);">Danger Zone</h2>
                <p class="card-subtitle">Permanently delete your account and all associated records. Export a backup first.</p>
              </div>
            </div>
            <button type="button" class="btn btn-danger" id="delete-account-btn">
              ${icon('trash')}<span>Delete Account</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  `;

  hydrateAvatarImages(container);

  const openPic = () => openAvatarEditorModal(() => { renderHeader(); renderProfile(container); });
  document.getElementById('profile-avatar-btn')?.addEventListener('click', openPic);
  document.getElementById('profile-change-pic-btn')?.addEventListener('click', openPic);

  document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const displayName = document.getElementById('p-name').value.trim();
    const email = document.getElementById('p-email').value.trim();
    const bio = document.getElementById('p-bio').value.trim();
    const mission2027 = document.getElementById('p-mission').value.trim();
    document.getElementById('err-p-name').textContent = '';
    document.getElementById('err-p-email').textContent = '';

    if (displayName.length < 2) {
      document.getElementById('err-p-name').textContent = 'Display name must be at least 2 characters.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      document.getElementById('err-p-email').textContent = 'Enter a valid email address.';
      return;
    }

    const btn = document.getElementById('profile-save-btn');
    btn.disabled = true;
    try {
      const updated = await api.put('/api/users/me', { displayName, email, bio, mission2027 });
      setState({ user: updated });
      renderHeader();
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('pw-error');
    errBox.classList.add('hidden');
    const currentPassword = document.getElementById('pw-current').value;
    const newPassword = document.getElementById('pw-new').value;
    const confirm = document.getElementById('pw-confirm').value;
    if (newPassword.length < 8) {
      errBox.textContent = 'New password must be at least 8 characters.';
      errBox.classList.remove('hidden');
      return;
    }
    if (newPassword !== confirm) {
      errBox.textContent = 'New password and confirmation do not match.';
      errBox.classList.remove('hidden');
      return;
    }
    const btn = document.getElementById('pw-save-btn');
    btn.disabled = true;
    try {
      await api.put('/api/users/me/password', { currentPassword, newPassword });
      e.target.reset();
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      errBox.textContent = err.message || 'Could not update password.';
      errBox.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('delete-account-btn')?.addEventListener('click', () => {
    openPasswordConfirmModal({
      title: 'Delete DHANYA Account',
      description: 'This permanently deletes your profile, settings, theme preferences, and personal records. This action cannot be undone.',
      confirmLabel: 'Permanently Delete',
      onConfirm: async (password) => {
        await api.delete('/api/users/me', { password });
        setToken(null);
        localStorage.removeItem('mode365_theme');
        window.location.replace('/login');
      }
    });
  });
}
