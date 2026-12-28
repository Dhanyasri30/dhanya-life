import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';

/**
 * Unified, accessible confirmation dialog used before EVERY destructive action in DHANYA.
 * Resolves to true when the user clicks Delete/Confirm, false when canceled.
 */
export function confirmDelete({
  title = 'Delete Item',
  message = 'Are you sure you want to delete this item?',
  detail = 'This item will be moved to Recently Deleted where you can restore it within 30 days.',
  confirmLabel = 'Delete',
  permanent = false
} = {}) {
  return new Promise((resolve) => {
    const existing = document.getElementById('confirm-dialog-overlay');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'confirm-dialog-overlay';
    el.className = 'modal-backdrop';
    el.style.zIndex = '1300';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'cd-title');
    el.setAttribute('aria-describedby', 'cd-msg');

    el.innerHTML = `
      <div class="modal-dialog" style="max-width:440px;">
        <div class="modal-header">
          <h3 id="cd-title" style="display:flex;align-items:center;gap:8px;color:var(--danger, #EF4444);">
            ${icon('trash')}<span>${escapeHtml(title)}</span>
          </h3>
          <button type="button" class="btn-icon" data-cd-cancel aria-label="Close">${icon('x')}</button>
        </div>
        <div class="stack" style="gap:10px;padding-bottom:6px;">
          <p id="cd-msg" style="font-size:0.95rem;color:var(--text-primary);line-height:1.5;">${escapeHtml(message)}</p>
          ${detail ? `<p class="text-muted" style="font-size:0.8rem;line-height:1.45;">${escapeHtml(detail)}</p>` : ''}
          ${permanent ? `<div class="alert alert-error" style="padding:8px 12px;font-size:0.78rem;">${icon('alertCircle')}<span>This action is permanent and cannot be undone.</span></div>` : ''}
        </div>
        <div class="modal-footer" style="margin-top:8px;">
          <button type="button" class="btn btn-secondary" data-cd-cancel>Cancel</button>
          <button type="button" class="btn btn-danger" id="cd-confirm">${icon('trash')}<span>${escapeHtml(confirmLabel)}</span></button>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    const finish = (result) => {
      document.removeEventListener('keydown', onKey);
      el.remove();
      resolve(result);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') finish(false);
    };
    document.addEventListener('keydown', onKey);

    el.addEventListener('click', (e) => { if (e.target === el) finish(false); });
    el.querySelectorAll('[data-cd-cancel]').forEach((b) => b.addEventListener('click', () => finish(false)));
    el.querySelector('#cd-confirm')?.addEventListener('click', () => finish(true));
    el.querySelector('[data-cd-cancel]')?.focus();
  });
}
