import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';

export function openPasswordConfirmModal({ title, description, confirmLabel = 'Confirm Delete', onConfirm }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  root.innerHTML = `
    <div class="modal-backdrop" id="active-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-dialog">
        <div class="modal-header">
          <div>
            <h3 id="modal-title">${escapeHtml(title)}</h3>
          </div>
          <button type="button" class="btn-icon" id="modal-close-btn" aria-label="Close modal">${icon('x')}</button>
        </div>
        <p class="text-secondary" style="font-size:0.88rem;margin-bottom:16px;">${escapeHtml(description)}</p>
        <div id="modal-error" class="alert alert-error hidden" style="margin-bottom:12px;"></div>
        <form id="modal-confirm-form">
          <div class="form-group">
            <label class="form-label" for="modal-password">Confirm with your password</label>
            <input class="input" id="modal-password" type="password" autocomplete="current-password" required placeholder="Enter current password">
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
            <button type="submit" class="btn btn-danger" id="modal-submit-btn">${escapeHtml(confirmLabel)}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const close = () => { root.innerHTML = ''; };
  document.getElementById('modal-close-btn')?.addEventListener('click', close);
  document.getElementById('modal-cancel-btn')?.addEventListener('click', close);
  document.getElementById('active-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'active-modal') close();
  });

  const escHandler = (e) => {
    if (e.key === 'Escape') {
      close();
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);

  const form = document.getElementById('modal-confirm-form');
  const submitBtn = document.getElementById('modal-submit-btn');
  const errBox = document.getElementById('modal-error');
  document.getElementById('modal-password')?.focus();

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = document.getElementById('modal-password').value;
    if (!pw) return;
    errBox.classList.add('hidden');
    submitBtn.disabled = true;
    try {
      await onConfirm(pw);
      close();
    } catch (err) {
      errBox.textContent = err.message || 'Verification failed.';
      errBox.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
    }
  });
}
