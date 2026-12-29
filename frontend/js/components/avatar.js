import { api } from '../api.js';
import { state, setState } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, initials } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from './confirm-dialog.js';

export const AVATAR_PRESETS = [
  { id: 'ocean', label: 'Ocean', bg: 'linear-gradient(135deg,#0EA5E9,#06B6D4)' },
  { id: 'violet', label: 'Violet', bg: 'linear-gradient(135deg,#7C3AED,#EC4899)' },
  { id: 'emerald', label: 'Emerald', bg: 'linear-gradient(135deg,#10B981,#0F766E)' },
  { id: 'sunset', label: 'Sunset', bg: 'linear-gradient(135deg,#F97316,#E11D48)' },
  { id: 'gold', label: 'Gold', bg: 'linear-gradient(135deg,#F59E0B,#78350F)' },
  { id: 'slate', label: 'Graphite', bg: 'linear-gradient(135deg,#334155,#64748B)' }
];

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;
let cachedPhotoUrl = null;
let cachedBlobUrl = null;
let inFlightPhotoUrl = null;
let inFlightPhotoPromise = null;

export function invalidateProfilePhotoCache() {
  if (cachedBlobUrl) {
    try { URL.revokeObjectURL(cachedBlobUrl); } catch {}
  }
  cachedPhotoUrl = null;
  cachedBlobUrl = null;
  inFlightPhotoUrl = null;
  inFlightPhotoPromise = null;
}

export async function hydrateAvatarImages(root = document) {
  const user = state.user || {};
  const imgs = root.querySelectorAll('img[data-profile-avatar]');
  if (!imgs.length || !user.profilePictureUrl) return;

  const targetUrl = user.profilePictureUrl;
  if (cachedPhotoUrl !== targetUrl || !cachedBlobUrl) {
    if (inFlightPhotoUrl !== targetUrl || !inFlightPhotoPromise) {
      inFlightPhotoUrl = targetUrl;
      inFlightPhotoPromise = api.fetchBlob(targetUrl)
        .then((blob) => {
          // Ignore stale response if cache was invalidated while in flight
          if (inFlightPhotoUrl !== targetUrl) return null;
          if (cachedBlobUrl) { try { URL.revokeObjectURL(cachedBlobUrl); } catch {} }
          cachedBlobUrl = URL.createObjectURL(blob);
          cachedPhotoUrl = targetUrl;
          return cachedBlobUrl;
        })
        .catch(() => null)
        .finally(() => {
          if (inFlightPhotoUrl === targetUrl) {
            inFlightPhotoUrl = null;
            inFlightPhotoPromise = null;
          }
        });
    }
    const resolved = await inFlightPhotoPromise;
    if (!resolved) return;
  }
  imgs.forEach((img) => {
    if (img.isConnected && cachedBlobUrl) img.src = cachedBlobUrl;
  });
}

export function renderAvatarHtml(user, { size = 32, fontSize = '0.8rem', extraClass = '' } = {}) {
  const u = user || state.user || {};
  const preset = AVATAR_PRESETS.find((p) => p.id === u.avatarPreset);
  const bgStyle = preset ? `background:${preset.bg};color:#FFFFFF;` : '';
  const dim = `width:${size}px;height:${size}px;font-size:${fontSize};border-radius:999px;overflow:hidden;flex-shrink:0;`;

  if (u.profilePictureUrl) {
    return `<span class="avatar ${extraClass}" style="${dim}padding:0;display:inline-flex;align-items:center;justify-content:center;"><img data-profile-avatar alt="${escapeHtml(u.displayName || 'Profile picture')}" style="width:100%;height:100%;object-fit:cover;display:block;"></span>`;
  }
  return `<span class="avatar ${extraClass}" style="${dim}${bgStyle}display:inline-grid;place-items:center;">${escapeHtml(initials(u.displayName))}</span>`;
}

export function openAvatarEditorModal(onUpdated = () => {}) {
  const user = state.user || {};
  const root = document.getElementById('modal-root');

  let loadedImg = null;
  let zoom = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let selectedFileType = 'image/jpeg';

  const close = () => { root.innerHTML = ''; };

  const drawCanvas = () => {
    const canvas = root.querySelector('#av-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const S = canvas.width;
    ctx.clearRect(0, 0, S, S);
    if (!loadedImg) return;

    const baseScale = Math.max(S / loadedImg.width, S / loadedImg.height);
    const scale = baseScale * zoom;
    const dw = loadedImg.width * scale;
    const dh = loadedImg.height * scale;
    const maxOffsetX = Math.max(0, (dw - S) / 2);
    const maxOffsetY = Math.max(0, (dh - S) / 2);
    offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, offsetX));
    offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, offsetY));

    ctx.save();
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(loadedImg, (S - dw) / 2 + offsetX, (S - dh) / 2 + offsetY, dw, dh);
    ctx.restore();
  };

  root.innerHTML = `
    <div class="modal-backdrop" id="av-bg">
      <div class="modal-dialog" style="max-width:480px;">
        <div class="modal-header">
          <h3>Change Profile Picture</h3>
          <button type="button" class="btn-icon" data-close>${icon('x')}</button>
        </div>

        <div class="stack" style="gap:16px;align-items:center;">
          <div style="position:relative;width:220px;height:220px;border-radius:50%;overflow:hidden;border:3px solid var(--accent);background:var(--bg-input);display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;" id="av-stage">
            <canvas id="av-canvas" width="400" height="400" style="width:100%;height:100%;display:none;"></canvas>
            <div id="av-placeholder">${renderAvatarHtml(user, { size: 214, fontSize: '4rem' })}</div>
          </div>

          <div id="av-crop-controls" style="width:100%;display:none;">
            <div class="row" style="gap:10px;align-items:center;justify-content:center;">
              <button type="button" class="btn-icon" id="av-zoom-out" title="Zoom out">${icon('zoomOut')}</button>
              <input type="range" id="av-zoom-range" min="1" max="3" step="0.05" value="1" style="flex:1;max-width:200px;">
              <button type="button" class="btn-icon" id="av-zoom-in" title="Zoom in">${icon('zoomIn')}</button>
            </div>
            <p class="text-muted" style="text-align:center;font-size:0.76rem;margin-top:4px;">Drag inside the circle to reposition your photo.</p>
          </div>

          <div class="row" style="gap:8px;justify-content:center;">
            <input type="file" id="av-file-input" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" style="display:none;">
            <button type="button" class="btn btn-secondary btn-sm" id="av-pick-btn">${icon('upload')}<span>Choose Image</span></button>
            ${user.profilePictureUrl ? `<button type="button" class="btn btn-danger btn-sm" id="av-remove-btn">${icon('trash')}<span>Remove</span></button>` : ''}
          </div>

          <div style="width:100%;">
            <div class="text-muted" style="font-size:0.75rem;font-weight:700;text-transform:uppercase;margin-bottom:8px;text-align:center;">Or Pick a Default Avatar</div>
            <div class="row" style="gap:8px;justify-content:center;">
              ${AVATAR_PRESETS.map((p) => `
                <button type="button" data-av-preset="${p.id}" title="${p.label}" style="width:42px;height:42px;border-radius:50%;border:2px solid ${user.avatarPreset === p.id ? 'var(--accent)' : 'transparent'};background:${p.bg};color:#fff;font-weight:700;font-size:0.85rem;cursor:pointer;">
                  ${escapeHtml(initials(user.displayName))}
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="modal-footer" style="margin-top:18px;">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="button" class="btn btn-primary" id="av-save-btn" disabled>${icon('save')}<span>Save Picture</span></button>
        </div>
      </div>
    </div>
  `;

  hydrateAvatarImages(root);

  root.querySelector('#av-bg')?.addEventListener('click', (e) => { if (e.target.id === 'av-bg') close(); });
  root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));

  const fileInput = root.querySelector('#av-file-input');
  const stage = root.querySelector('#av-stage');
  const canvas = root.querySelector('#av-canvas');
  const placeholder = root.querySelector('#av-placeholder');
  const cropControls = root.querySelector('#av-crop-controls');
  const saveBtn = root.querySelector('#av-save-btn');
  const zoomRange = root.querySelector('#av-zoom-range');

  root.querySelector('#av-pick-btn')?.addEventListener('click', () => fileInput.click());
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Please select a JPG, JPEG, PNG, or WEBP image.', 'error');
      return;
    }
    if (file.size > MAX_BYTES) {
      showToast('Image must be 10 MB or smaller.', 'error');
      return;
    }
    selectedFileType = file.type === 'image/png' ? 'image/png' : (file.type === 'image/webp' ? 'image/webp' : 'image/jpeg');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      loadedImg = img;
      zoom = 1; offsetX = 0; offsetY = 0;
      zoomRange.value = '1';
      placeholder.style.display = 'none';
      canvas.style.display = 'block';
      cropControls.style.display = 'block';
      saveBtn.disabled = false;
      drawCanvas();
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); showToast('Could not read image file.', 'error'); };
    img.src = url;
  });

  zoomRange?.addEventListener('input', () => { zoom = Number(zoomRange.value); drawCanvas(); });
  root.querySelector('#av-zoom-in')?.addEventListener('click', () => { zoom = Math.min(3, +(zoom + 0.15).toFixed(2)); zoomRange.value = String(zoom); drawCanvas(); });
  root.querySelector('#av-zoom-out')?.addEventListener('click', () => { zoom = Math.max(1, +(zoom - 0.15).toFixed(2)); zoomRange.value = String(zoom); drawCanvas(); });

  const startDrag = (x, y) => { if (!loadedImg) return; dragging = true; dragStartX = x; dragStartY = y; stage.style.cursor = 'grabbing'; };
  const moveDrag = (x, y) => {
    if (!dragging || !loadedImg) return;
    const rect = stage.getBoundingClientRect();
    const factor = canvas.width / Math.max(1, rect.width);
    offsetX += (x - dragStartX) * factor;
    offsetY += (y - dragStartY) * factor;
    dragStartX = x; dragStartY = y;
    drawCanvas();
  };
  const endDrag = () => { dragging = false; stage.style.cursor = 'grab'; };

  stage?.addEventListener('pointerdown', (e) => { startDrag(e.clientX, e.clientY); stage.setPointerCapture(e.pointerId); });
  stage?.addEventListener('pointermove', (e) => moveDrag(e.clientX, e.clientY));
  stage?.addEventListener('pointerup', endDrag);
  stage?.addEventListener('pointercancel', endDrag);

  root.querySelectorAll('[data-av-preset]').forEach((btn) => btn.addEventListener('click', async () => {
    const preset = btn.getAttribute('data-av-preset');
    try {
      const updated = await api.put('/api/profile/avatar-preset', { avatarPreset: preset });
      invalidateProfilePhotoCache();
      setState({ user: updated });
      showToast('Avatar style updated!', 'success');
      close();
      onUpdated(updated);
    } catch (err) { showToast(err.message || 'Could not update avatar.', 'error'); }
  }));

  root.querySelector('#av-remove-btn')?.addEventListener('click', async () => {
    if (!(await confirmDelete({ title: 'Remove Profile Picture', message: 'Are you sure you want to remove your profile picture?', detail: 'You can upload a new one or pick a default avatar anytime.', confirmLabel: 'Remove', permanent: true }))) return;
    try {
      const updated = await api.post('/api/profile/photo/remove', {});
      invalidateProfilePhotoCache();
      setState({ user: updated });
      showToast('Profile picture removed.', 'success');
      close();
      onUpdated(updated);
    } catch (err) { showToast(err.message || 'Could not remove picture.', 'error'); }
  });

  saveBtn?.addEventListener('click', () => {
    if (!loadedImg) return;
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span>Uploading...</span>';
    const ext = selectedFileType === 'image/png' ? 'png' : (selectedFileType === 'image/webp' ? 'webp' : 'jpg');
    canvas.toBlob(async (blob) => {
      if (!blob) { saveBtn.disabled = false; showToast('Could not process image.', 'error'); return; }
      const fd = new FormData();
      fd.append('file', blob, `avatar.${ext}`);
      try {
        const updated = await api.upload('/api/profile/photo', fd);
        invalidateProfilePhotoCache();
        setState({ user: updated });
        showToast('Profile picture updated!', 'success');
        close();
        onUpdated(updated);
      } catch (err) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = `${icon('save')}<span>Save Picture</span>`;
        showToast(err.message || 'Upload failed.', 'error');
      }
    }, selectedFileType, 0.92);
  });
}
