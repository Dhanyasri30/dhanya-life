import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';
import { showToast } from '../utils/toast.js';
import { confirmDelete } from '../components/confirm-dialog.js';
import { getTodayIso, shiftIsoDate } from '../utils/date-helpers.js';

const DEFAULT_CATEGORIES = ['College', 'Friends', 'Family', 'Travel', 'Events', 'Achievements', 'Projects', 'Celebrations', 'Personal', 'Other'];
const MOODS = ['Joyful', 'Grateful', 'Proud', 'Peaceful', 'Excited', 'Funny', 'Reflective', 'Emotional'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

// Session-scoped cache of private authenticated blob URLs (never leaks tokens in URL query strings)
const privateImageCache = new Map();

async function resolvePrivatePhotoUrl(photoUrl) {
  if (!photoUrl) return '';
  if (!photoUrl.startsWith('/api/memories/photos/')) return photoUrl;
  if (privateImageCache.has(photoUrl)) return privateImageCache.get(photoUrl);
  try {
    const blob = await api.fetchBlob(photoUrl);
    const objUrl = URL.createObjectURL(blob);
    privateImageCache.set(photoUrl, objUrl);
    return objUrl;
  } catch {
    return '';
  }
}

async function hydratePrivateImages(root) {
  const imgs = root.querySelectorAll('img[data-private-src]');
  await Promise.all(Array.from(imgs).map(async (img) => {
    const src = img.getAttribute('data-private-src');
    if (!src) return;
    const objUrl = await resolvePrivatePhotoUrl(src);
    if (objUrl && img.isConnected) {
      img.src = objUrl;
      img.removeAttribute('data-private-src');
    }
  }));
}

function invalidatePrivatePhoto(photoUrl) {
  if (!photoUrl) return;
  const cached = privateImageCache.get(photoUrl);
  if (cached) {
    try { URL.revokeObjectURL(cached); } catch {}
    privateImageCache.delete(photoUrl);
  }
}

function formatDateNice(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTimestamp(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return ts; }
}

function openLightbox(photos, startIndex = 0, memoryTitle = '') {
  if (!photos || !photos.length) return;
  let idx = Math.max(0, Math.min(startIndex, photos.length - 1));
  let zoom = 1;

  const existing = document.getElementById('mem-lightbox-overlay');
  if (existing) existing.remove();

  const el = document.createElement('div');
  el.id = 'mem-lightbox-overlay';
  el.className = 'mem-lightbox';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Photograph viewer');
  document.body.appendChild(el);

  const renderLb = () => {
    const p = photos[idx];
    el.innerHTML = `
      <div class="mem-lb-top">
        <div>
          <strong>${escapeHtml(memoryTitle || 'Memory Photograph')}</strong>
          <div style="font-size:0.75rem;color:#94a3b8;">Photo ${idx + 1} of ${photos.length} · ${escapeHtml(p.originalFilename || '')} (${formatBytes(p.fileSizeBytes)})</div>
        </div>
        <div class="mem-lb-controls">
          <button type="button" class="mem-lb-btn" id="lb-zoom-out" title="Zoom out (-)">${icon('zoomOut')}</button>
          <span style="min-width:44px;text-align:center;font-size:0.8rem;">${Math.round(zoom * 100)}%</span>
          <button type="button" class="mem-lb-btn" id="lb-zoom-in" title="Zoom in (+)">${icon('zoomIn')}</button>
          <button type="button" class="mem-lb-btn" id="lb-zoom-reset" title="Reset zoom (0)">${icon('maximize')}</button>
          <button type="button" class="mem-lb-btn" id="lb-close" title="Close (Esc)">${icon('x')}</button>
        </div>
      </div>
      <div class="mem-lb-stage">
        ${photos.length > 1 ? `<button type="button" class="mem-lb-nav prev" id="lb-prev" aria-label="Previous photo">${icon('chevronLeft')}</button>` : ''}
        <img id="lb-img" data-private-src="${escapeHtml(p.photoUrl)}" alt="${escapeHtml(p.caption || memoryTitle || 'Memory photograph')}" style="transform:scale(${zoom});">
        ${photos.length > 1 ? `<button type="button" class="mem-lb-nav next" id="lb-next" aria-label="Next photo">${icon('chevronRight')}</button>` : ''}
      </div>
      <div class="mem-lb-foot">
        <span>${p.caption ? escapeHtml(p.caption) : '<span style="color:#94a3b8;">No caption</span>'}</span>
        <span style="color:#94a3b8;font-size:0.78rem;">Uploaded ${escapeHtml(formatTimestamp(p.uploadedAt))}</span>
      </div>
    `;
    hydratePrivateImages(el);

    el.querySelector('#lb-close')?.addEventListener('click', close);
    el.querySelector('#lb-zoom-in')?.addEventListener('click', () => { zoom = Math.min(3, +(zoom + 0.25).toFixed(2)); updateZoom(); });
    el.querySelector('#lb-zoom-out')?.addEventListener('click', () => { zoom = Math.max(0.5, +(zoom - 0.25).toFixed(2)); updateZoom(); });
    el.querySelector('#lb-zoom-reset')?.addEventListener('click', () => { zoom = 1; updateZoom(); });
    el.querySelector('#lb-prev')?.addEventListener('click', () => { idx = (idx - 1 + photos.length) % photos.length; zoom = 1; renderLb(); });
    el.querySelector('#lb-next')?.addEventListener('click', () => { idx = (idx + 1) % photos.length; zoom = 1; renderLb(); });
  };

  const updateZoom = () => {
    const img = el.querySelector('#lb-img');
    if (img) img.style.transform = `scale(${zoom})`;
    const span = el.querySelector('.mem-lb-controls span');
    if (span) span.textContent = `${Math.round(zoom * 100)}%`;
  };

  const onKey = (e) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' && photos.length > 1) { idx = (idx - 1 + photos.length) % photos.length; zoom = 1; renderLb(); }
    else if (e.key === 'ArrowRight' && photos.length > 1) { idx = (idx + 1) % photos.length; zoom = 1; renderLb(); }
    else if (e.key === '+' || e.key === '=') { zoom = Math.min(3, +(zoom + 0.25).toFixed(2)); updateZoom(); }
    else if (e.key === '-') { zoom = Math.max(0.5, +(zoom - 0.25).toFixed(2)); updateZoom(); }
    else if (e.key === '0') { zoom = 1; updateZoom(); }
  };

  const close = () => {
    document.removeEventListener('keydown', onKey);
    el.remove();
  };

  document.addEventListener('keydown', onKey);
  renderLb();
}

export async function renderMemories(container) {
  const tz = state.settings?.general?.timeZone || 'Asia/Kolkata';
  const today = getTodayIso(tz);
  const yesterday = shiftIsoDate(today, -1);
  const urlParams = new URLSearchParams(window.location.search);
  const initialDate = urlParams.get('date') || '';

  let activeTab = 'timeline'; // timeline | albums | recap
  let selectedMemoryId = null;
  let selectedAlbumId = null;
  let recapYear = Number(today.slice(0, 4)) || 2027;

  let memories = [];
  let albums = [];
  let tags = [];
  let categories = [...DEFAULT_CATEGORIES];
  let recap = null;
  let albumDetail = null;

  const filters = {
    q: '',
    date: initialDate,
    month: '',
    year: '',
    category: '',
    albumId: '',
    tagId: '',
    people: '',
    place: '',
    favoritesOnly: false
  };

  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:42px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Opening your private Memories & Moments book...</p></div></div>`;

  const hasActiveFilters = () => Object.entries(filters).some(([k, v]) => k === 'favoritesOnly' ? v === true : String(v || '').trim() !== '');

  const buildSearchQuery = () => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (k === 'favoritesOnly') { if (v) p.set('favoritesOnly', 'true'); }
      else if (String(v || '').trim() !== '') p.set(k, String(v).trim());
    });
    return p.toString();
  };

  const loadMetadataAndList = async () => {
    try {
      const sq = buildSearchQuery();
      const [memList, albList, tagList, catList] = await Promise.all([
        sq ? api.get(`/api/memories/search?${sq}`) : api.get('/api/memories'),
        api.get('/api/memory-albums'),
        api.get('/api/memory-tags'),
        api.get('/api/memories/categories')
      ]);
      memories = memList || [];
      albums = albList || [];
      tags = tagList || [];
      categories = Array.from(new Set([...DEFAULT_CATEGORIES, ...(catList || [])]));
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load memories.')}</span></div>`;
      return false;
    }
    return true;
  };

  const loadRecap = async () => {
    recap = await api.get(`/api/memories/recap?year=${recapYear}`);
  };

  const loadAlbumDetail = async (id) => {
    albumDetail = await api.get(`/api/memory-albums/${id}`);
  };

  const groupMemoriesForTimeline = (list) => {
    const groups = {
      Today: [],
      Yesterday: [],
      'This Week': [],
      'This Month': [],
      'Previous Months': [],
      'Earlier Years': []
    };
    const currentYear = today.slice(0, 4);
    const currentYm = today.slice(0, 7);
    const weekStart = shiftIsoDate(today, -6);

    for (const m of list) {
      const d = m.eventDate || '';
      if (d === today) groups.Today.push(m);
      else if (d === yesterday) groups.Yesterday.push(m);
      else if (d >= weekStart && d <= today) groups['This Week'].push(m);
      else if (d.slice(0, 7) === currentYm) groups['This Month'].push(m);
      else if (d.slice(0, 4) === currentYear) groups['Previous Months'].push(m);
      else groups['Earlier Years'].push(m);
    }
    return Object.entries(groups).filter(([, arr]) => arr.length > 0);
  };

  const openMemoryModal = (existing = null, defaultDate = null) => {
    const root = document.getElementById('modal-root');
    const pendingFiles = []; // { file, caption, previewUrl }
    let selectedAlbums = new Set(existing?.albumIds || []);
    let selectedTags = new Set((existing?.tags || []).map((t) => t.id));
    let customCatMode = existing && !DEFAULT_CATEGORIES.includes(existing.category);

    const close = () => {
      pendingFiles.forEach((pf) => { try { URL.revokeObjectURL(pf.previewUrl); } catch {} });
      root.innerHTML = '';
    };

    const renderPreviews = () => {
      const wrap = root.querySelector('#mem-preview-list');
      if (!wrap) return;
      if (!pendingFiles.length) { wrap.innerHTML = ''; return; }
      wrap.innerHTML = pendingFiles.map((pf, i) => `
        <div class="mem-preview-item">
          <div class="mem-preview-thumb">
            <img src="${pf.previewUrl}" alt="Preview ${escapeHtml(pf.file.name)}">
            <button type="button" class="mem-preview-remove" data-rm-pf="${i}" title="Remove photo">${icon('x')}</button>
          </div>
          <div class="mem-preview-caption">
            <input class="input" data-cap-pf="${i}" maxlength="400" placeholder="Optional caption for this photo..." value="${escapeHtml(pf.caption)}">
            <div class="text-muted" style="font-size:0.7rem;margin-top:4px;">${escapeHtml(pf.file.name)} · ${formatBytes(pf.file.size)}</div>
          </div>
        </div>
      `).join('');
      wrap.querySelectorAll('[data-rm-pf]').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.getAttribute('data-rm-pf'));
        try { URL.revokeObjectURL(pendingFiles[i].previewUrl); } catch {}
        pendingFiles.splice(i, 1);
        renderPreviews();
      }));
      wrap.querySelectorAll('[data-cap-pf]').forEach((inp) => inp.addEventListener('input', () => {
        pendingFiles[Number(inp.getAttribute('data-cap-pf'))].caption = inp.value;
      }));
    };

    const addFiles = (fileList) => {
      for (const file of Array.from(fileList || [])) {
        if (!ALLOWED_TYPES.includes(file.type)) {
          showToast(`Skipped "${file.name}" — only JPG, JPEG, PNG, and WEBP are supported.`, 'error');
          continue;
        }
        if (file.size > MAX_PHOTO_BYTES) {
          showToast(`Skipped "${file.name}" — max size is 10 MB per photo.`, 'error');
          continue;
        }
        if (pendingFiles.length + (existing?.photoCount || 0) >= 20) {
          showToast('Maximum 20 photos allowed per memory.', 'error');
          break;
        }
        pendingFiles.push({ file, caption: '', previewUrl: URL.createObjectURL(file) });
      }
      renderPreviews();
    };

    root.innerHTML = `
      <div class="modal-backdrop" id="mem-modal-bg">
        <div class="modal-dialog" style="max-width:720px;max-height:92vh;overflow-y:auto;">
          <div class="modal-header">
            <h3>${existing ? 'Edit Memory' : 'Capture a New Memory'}</h3>
            <button type="button" class="btn-icon" data-close>${icon('x')}</button>
          </div>
          <form id="mem-form" class="stack" style="gap:14px;">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Memory Title *</label>
                <input class="input" id="m-title" required maxlength="180" placeholder="e.g., Sunset trip with college friends" value="${escapeHtml(existing?.title || '')}">
              </div>
              <div class="form-group">
                <label class="form-label">Date of Event *</label>
                <input class="input" id="m-date" type="date" required value="${escapeHtml(existing?.eventDate || defaultDate || filters.date || today)}">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">What happened that day? *</label>
              <textarea class="textarea" id="m-desc" required maxlength="4000" rows="3" placeholder="Write the story of this moment...">${escapeHtml(existing?.description || '')}</textarea>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">People Involved (optional)</label>
                <input class="input" id="m-people" maxlength="400" placeholder="e.g., Rahul, Ananya, Family" value="${escapeHtml(existing?.peopleInvolved || '')}">
              </div>
              <div class="form-group">
                <label class="form-label">Place / Location (optional)</label>
                <input class="input" id="m-place" maxlength="240" placeholder="e.g., College Auditorium, Marina Beach" value="${escapeHtml(existing?.locationText || '')}">
              </div>
              <div class="form-group">
                <label class="form-label">Category *</label>
                <select class="select" id="m-cat-sel">
                  ${categories.map((c) => `<option value="${escapeHtml(c)}"${!customCatMode && (existing?.category || 'Personal') === c ? ' selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                  <option value="__custom__"${customCatMode ? ' selected' : ''}>+ Custom Category...</option>
                </select>
                <input class="input" id="m-cat-custom" maxlength="60" placeholder="Enter custom category name" style="margin-top:6px;display:${customCatMode ? 'block' : 'none'};" value="${customCatMode ? escapeHtml(existing?.category || '') : ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Mood (optional)</label>
                <select class="select" id="m-mood">
                  <option value="">Select mood...</option>
                  ${MOODS.map((md) => `<option value="${md}"${existing?.mood === md ? ' selected' : ''}>${md}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Personal Notes (optional)</label>
              <textarea class="textarea" id="m-notes" maxlength="4000" rows="2" placeholder="Little details you never want to forget...">${escapeHtml(existing?.personalNotes || '')}</textarea>
            </div>

            <div class="form-group">
              <label class="row" style="gap:8px;cursor:pointer;font-size:0.88rem;font-weight:600;">
                <input type="checkbox" id="m-fav"${existing?.favorite ? ' checked' : ''}>
                <span>Mark as a Favorite Memory (included in Yearly Recap)</span>
              </label>
            </div>

            ${albums.length ? `
              <div class="form-group">
                <label class="form-label">Add to Albums (no image duplication)</label>
                <div class="chip-row">
                  ${albums.map((a) => `<button type="button" class="chip-toggle${selectedAlbums.has(a.id) ? ' active' : ''}" data-pick-alb="${a.id}">${icon('folder')} <span>${escapeHtml(a.name)}</span></button>`).join('')}
                </div>
              </div>
            ` : ''}

            <div class="form-group">
              <label class="form-label">Tags</label>
              <div class="chip-row" id="m-tags-chips">
                ${tags.map((t) => `<button type="button" class="chip-toggle${selectedTags.has(t.id) ? ' active' : ''}" data-pick-tag="${t.id}" style="border-color:${escapeHtml(t.colorHex)}66;">#${escapeHtml(t.name)}</button>`).join('')}
              </div>
              <div class="row" style="margin-top:8px;gap:8px;">
                <input class="input" id="m-new-tag" maxlength="60" placeholder="Create new tag..." style="max-width:220px;height:36px;">
                <button type="button" class="btn btn-secondary btn-sm" id="m-add-tag-btn">${icon('plus')}<span>Add Tag</span></button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">${existing ? 'Add More Photographs' : 'Photographs'} (JPG, JPEG, PNG, WEBP · max 10 MB each · private)</label>
              <div class="mem-dropzone" id="mem-dropzone">
                <input type="file" id="m-files" multiple accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" style="display:none;">
                <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
                  ${icon('upload')}
                  <strong>Click to choose photos or drag & drop here</strong>
                  <span class="text-muted" style="font-size:0.78rem;">Preview and add captions before saving. Stored privately for your account only.</span>
                </div>
              </div>
              <div class="mem-preview-list" id="mem-preview-list"></div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-close>Cancel</button>
              <button type="submit" class="btn btn-primary" id="m-submit-btn">${icon('save')}<span>${existing ? 'Save Changes' : 'Save Memory'}</span></button>
            </div>
          </form>
        </div>
      </div>
    `;

    root.querySelector('#mem-modal-bg')?.addEventListener('click', (e) => { if (e.target.id === 'mem-modal-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));

    const catSel = root.querySelector('#m-cat-sel');
    const catCustom = root.querySelector('#m-cat-custom');
    catSel?.addEventListener('change', () => {
      catCustom.style.display = catSel.value === '__custom__' ? 'block' : 'none';
      if (catSel.value === '__custom__') catCustom.focus();
    });

    root.querySelectorAll('[data-pick-alb]').forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-pick-alb');
      if (selectedAlbums.has(id)) selectedAlbums.delete(id); else selectedAlbums.add(id);
      b.classList.toggle('active');
    }));

    const bindTagChip = (b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-pick-tag');
      if (selectedTags.has(id)) selectedTags.delete(id); else selectedTags.add(id);
      b.classList.toggle('active');
    });
    root.querySelectorAll('[data-pick-tag]').forEach(bindTagChip);

    root.querySelector('#m-add-tag-btn')?.addEventListener('click', async () => {
      const inp = root.querySelector('#m-new-tag');
      const name = inp.value.trim();
      if (!name) return;
      try {
        const created = await api.post('/api/memory-tags', { name, colorHex: '#EC4899' });
        tags.push(created);
        selectedTags.add(created.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-toggle active';
        btn.setAttribute('data-pick-tag', created.id);
        btn.textContent = `#${created.name}`;
        bindTagChip(btn);
        root.querySelector('#m-tags-chips').appendChild(btn);
        inp.value = '';
        showToast(`Tag #${created.name} added.`, 'success');
      } catch (err) { showToast(err.message || 'Could not create tag.', 'error'); }
    });

    const dz = root.querySelector('#mem-dropzone');
    const fileInput = root.querySelector('#m-files');
    dz?.addEventListener('click', () => fileInput.click());
    dz?.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('is-drag'); });
    dz?.addEventListener('dragleave', () => dz.classList.remove('is-drag'));
    dz?.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('is-drag'); addFiles(e.dataTransfer.files); });
    fileInput?.addEventListener('change', () => { addFiles(fileInput.files); fileInput.value = ''; });

    root.querySelector('#mem-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const catVal = catSel.value === '__custom__' ? catCustom.value.trim() : catSel.value;
      if (!catVal) { showToast('Please enter a category name.', 'error'); return; }
      const submitBtn = root.querySelector('#m-submit-btn');
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Saving...</span>';

      try {
        const payload = {
          title: root.querySelector('#m-title').value.trim(),
          eventDate: root.querySelector('#m-date').value,
          description: root.querySelector('#m-desc').value.trim(),
          peopleInvolved: root.querySelector('#m-people').value.trim(),
          locationText: root.querySelector('#m-place').value.trim(),
          category: catVal,
          mood: root.querySelector('#m-mood').value || '',
          personalNotes: root.querySelector('#m-notes').value.trim(),
          favorite: root.querySelector('#m-fav').checked,
          albumIds: Array.from(selectedAlbums),
          tagIds: Array.from(selectedTags)
        };
        const saved = existing
          ? await api.put(`/api/memories/${existing.id}`, payload)
          : await api.post('/api/memories', payload);

        if (pendingFiles.length) {
          const fd = new FormData();
          pendingFiles.forEach((pf) => {
            fd.append('files', pf.file);
            fd.append('captions', pf.caption || '');
          });
          await api.upload(`/api/memories/${saved.id}/photos`, fd);
        }

        showToast(existing ? 'Memory updated!' : 'Memory preserved in your private album!', 'success');
        close();
        await loadMetadataAndList();
        if (selectedAlbumId) await loadAlbumDetail(selectedAlbumId);
        if (activeTab === 'recap') await loadRecap();
        selectedMemoryId = saved.id;
        render();
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `${icon('save')}<span>${existing ? 'Save Changes' : 'Save Memory'}</span>`;
        showToast(err.message || 'Could not save memory.', 'error');
      }
    });
  };

  const openAlbumModal = (existing = null) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="alb-bg"><div class="modal-dialog">
        <div class="modal-header"><h3>${existing ? 'Edit Album' : 'Create Photo Album'}</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
        <form id="alb-form" class="stack" style="gap:12px;">
          <div class="form-group"><label class="form-label">Album Name *</label><input class="input" id="alb-name" required maxlength="120" placeholder="e.g., 2027 College Memories" value="${escapeHtml(existing?.name || '')}"></div>
          <div class="form-group"><label class="form-label">Description (optional)</label><textarea class="textarea" id="alb-desc" maxlength="500" rows="2" placeholder="What moments belong in this album?">${escapeHtml(existing?.description || '')}</textarea></div>
          <div class="modal-footer">
            ${existing ? `<button type="button" class="btn btn-danger" id="alb-del">${icon('trash')}<span>Delete Album</span></button>` : ''}
            <button type="button" class="btn btn-secondary" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? 'Save' : 'Create Album'}</button>
          </div>
        </form>
      </div></div>
    `;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#alb-bg')?.addEventListener('click', (e) => { if (e.target.id === 'alb-bg') close(); });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    root.querySelector('#alb-del')?.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Album', message: `Are you sure you want to delete "${existing.name}"?`, detail: 'Your memories and photographs will remain completely safe.' }))) return;
      try {
        await api.delete(`/api/memory-albums/${existing.id}`);
        showToast('Album deleted.', 'success');
        if (selectedAlbumId === existing.id) { selectedAlbumId = null; albumDetail = null; }
        close();
        await loadMetadataAndList();
        render();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    });
    root.querySelector('#alb-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        name: root.querySelector('#alb-name').value.trim(),
        description: root.querySelector('#alb-desc').value.trim(),
        coverPhotoId: existing?.coverPhotoId || null
      };
      try {
        if (existing) await api.put(`/api/memory-albums/${existing.id}`, payload);
        else await api.post('/api/memory-albums', payload);
        showToast(existing ? 'Album updated!' : 'Album created!', 'success');
        close();
        await loadMetadataAndList();
        if (selectedAlbumId) await loadAlbumDetail(selectedAlbumId);
        render();
      } catch (err) { showToast(err.message || 'Save failed.', 'error'); }
    });
  };

  const renderMemoryCard = (m) => `
    <article class="mem-card" data-open-mem="${m.id}">
      <div class="mem-card-cover">
        ${m.featuredPhotoUrl
          ? `<img data-private-src="${escapeHtml(m.featuredPhotoUrl)}" alt="${escapeHtml(m.title)}" loading="lazy">`
          : `<div class="mem-card-placeholder">${icon('camera')}<span>No photos yet</span></div>`}
        <button type="button" class="mem-fav-btn${m.favorite ? ' is-fav' : ''}" data-toggle-fav="${m.id}" data-fav-next="${!m.favorite}" title="${m.favorite ? 'Remove from favorites' : 'Mark as favorite'}">${icon('heart')}</button>
        ${m.photoCount > 0 ? `<span class="mem-photo-badge">${icon('images')}<span>${m.photoCount}</span></span>` : ''}
      </div>
      <div class="mem-card-body">
        <div class="mem-card-meta">
          <span>${escapeHtml(formatDateNice(m.eventDate))}</span>
          <span class="badge badge-accent">${escapeHtml(m.category)}</span>
        </div>
        <div class="mem-card-title">${escapeHtml(m.title)}</div>
        <div class="mem-card-desc">${escapeHtml(m.description)}</div>
        <div class="mem-card-foot">
          ${m.locationText ? `<span class="mem-meta-pill">${icon('mapPin')}<span>${escapeHtml(m.locationText)}</span></span>` : ''}
          ${m.peopleInvolved ? `<span class="mem-meta-pill">${icon('users')}<span>${escapeHtml(m.peopleInvolved)}</span></span>` : ''}
          ${m.mood ? `<span class="mem-meta-pill">${escapeHtml(m.mood)}</span>` : ''}
          ${(m.tags || []).slice(0, 2).map((t) => `<span class="mem-meta-pill">#${escapeHtml(t.name)}</span>`).join('')}
        </div>
      </div>
    </article>
  `;

  const renderDetailView = async () => {
    const m = memories.find((x) => x.id === selectedMemoryId) || await api.get(`/api/memories/${selectedMemoryId}`);
    const linkedAlbums = new Set(m.albumIds || []);

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div class="row" style="gap:10px;">
            <button type="button" class="btn btn-secondary btn-sm" id="md-back">${icon('chevronLeft')}<span>Back</span></button>
            <div>
              <h1>${escapeHtml(m.title)}</h1>
              <p>${escapeHtml(formatDateNice(m.eventDate))} · Saved ${escapeHtml(formatTimestamp(m.createdAt))}</p>
            </div>
          </div>
          <div class="row" style="gap:8px;">
            <button type="button" class="btn btn-secondary" id="md-fav">${icon('heart')}<span>${m.favorite ? 'Favorited' : 'Favorite'}</span></button>
            <button type="button" class="btn btn-secondary" id="md-edit">${icon('edit')}<span>Edit</span></button>
            <button type="button" class="btn btn-danger" id="md-del">${icon('trash')}<span>Delete</span></button>
          </div>
        </div>

        <div class="card mem-detail-hero">
          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <span class="badge badge-accent">${escapeHtml(m.category)}</span>
            ${m.mood ? `<span class="mem-meta-pill">${escapeHtml(m.mood)}</span>` : ''}
            ${m.locationText ? `<span class="mem-meta-pill">${icon('mapPin')}<span>${escapeHtml(m.locationText)}</span></span>` : ''}
            ${m.peopleInvolved ? `<span class="mem-meta-pill">${icon('users')}<span>${escapeHtml(m.peopleInvolved)}</span></span>` : ''}
            ${(m.tags || []).map((t) => `<span class="mem-meta-pill">#${escapeHtml(t.name)}</span>`).join('')}
          </div>

          <div>
            <div class="text-muted" style="font-size:0.75rem;font-weight:700;text-transform:uppercase;margin-bottom:6px;">What Happened</div>
            <p class="mem-story-text">${escapeHtml(m.description)}</p>
          </div>

          ${m.personalNotes ? `
            <div style="padding:14px;border-radius:var(--radius-md);background:var(--bg-input);border-left:3px solid var(--accent);">
              <div class="text-muted" style="font-size:0.75rem;font-weight:700;text-transform:uppercase;margin-bottom:4px;">Personal Notes</div>
              <p class="mem-story-text" style="font-size:0.9rem;">${escapeHtml(m.personalNotes)}</p>
            </div>
          ` : ''}

          ${albums.length ? `
            <div>
              <div class="text-muted" style="font-size:0.75rem;font-weight:700;text-transform:uppercase;margin-bottom:6px;">Albums (click to include/remove without duplicating files)</div>
              <div class="chip-row">
                ${albums.map((a) => `<button type="button" class="chip-toggle${linkedAlbums.has(a.id) ? ' active' : ''}" data-md-alb="${a.id}">${icon('folder')}<span>${escapeHtml(a.name)}</span></button>`).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Photographs (${m.photoCount})</h3>
              <p class="card-subtitle">Private to your account · Click any photo to view full-screen with zoom.</p>
            </div>
            <div>
              <input type="file" id="md-add-files" multiple accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" style="display:none;">
              <button type="button" class="btn btn-primary btn-sm" id="md-upload-btn">${icon('upload')}<span>Add Photos</span></button>
            </div>
          </div>

          ${m.photos && m.photos.length ? `
            <div class="mem-masonry">
              ${m.photos.map((p, idx) => `
                <figure class="mem-photo-tile">
                  <div class="mem-photo-img-wrap" data-lb-idx="${idx}">
                    <img data-private-src="${escapeHtml(p.photoUrl)}" alt="${escapeHtml(p.caption || m.title)}">
                  </div>
                  <figcaption class="mem-photo-caption-bar">
                    <div class="mem-photo-caption-text">${p.caption ? escapeHtml(p.caption) : '<span class="text-muted">No caption</span>'}</div>
                    <div class="mem-photo-info-row">
                      <span>Uploaded ${escapeHtml(formatTimestamp(p.uploadedAt))} · ${formatBytes(p.fileSizeBytes)}</span>
                      <div class="row" style="gap:4px;">
                        <button type="button" class="btn-icon" data-cap-edit="${p.id}" title="Edit caption">${icon('edit')}</button>
                        <button type="button" class="btn-icon" data-replace-ph="${p.id}" title="Replace image">${icon('refreshCw')}</button>
                        <button type="button" class="btn-icon" data-del-ph="${p.id}" title="Delete photo">${icon('trash')}</button>
                      </div>
                    </div>
                  </figcaption>
                </figure>
              `).join('')}
            </div>
            <input type="file" id="md-replace-input" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" style="display:none;">
          ` : `<div class="empty-state">${icon('camera')}<strong>No photographs attached yet</strong><p class="text-muted">Click "Add Photos" to preserve images from this moment.</p></div>`}
        </div>
      </section>
    `;

    hydratePrivateImages(container);

    container.querySelector('#md-back')?.addEventListener('click', () => { selectedMemoryId = null; render(); });
    container.querySelector('#md-fav')?.addEventListener('click', async () => {
      await api.patch(`/api/memories/${m.id}/favorite`, { favorite: !m.favorite });
      await loadMetadataAndList();
      if (activeTab === 'recap') await loadRecap();
      render();
    });
    container.querySelector('#md-edit')?.addEventListener('click', () => openMemoryModal(m));
    container.querySelector('#md-del')?.addEventListener('click', async () => {
      if (!(await confirmDelete({ title: 'Delete Memory', message: `Are you sure you want to delete "${m.title}"?`, detail: 'This memory and its photographs will be moved to Recently Deleted for 30 days.' }))) return;
      await api.delete(`/api/memories/${m.id}`);
      (m.photos || []).forEach((p) => invalidatePrivatePhoto(p.photoUrl));
      showToast('Memory deleted.', 'success');
      selectedMemoryId = null;
      await loadMetadataAndList();
      if (selectedAlbumId) await loadAlbumDetail(selectedAlbumId);
      if (activeTab === 'recap') await loadRecap();
      render();
    });

    container.querySelectorAll('[data-md-alb]').forEach((b) => b.addEventListener('click', async () => {
      const aid = b.getAttribute('data-md-alb');
      try {
        if (linkedAlbums.has(aid)) {
          await api.delete(`/api/memories/${m.id}/albums/${aid}`);
          linkedAlbums.delete(aid);
          b.classList.remove('active');
          showToast('Removed from album.', 'info');
        } else {
          await api.post(`/api/memories/${m.id}/albums/${aid}`, {});
          linkedAlbums.add(aid);
          b.classList.add('active');
          showToast('Added to album!', 'success');
        }
        await loadMetadataAndList();
      } catch (err) { showToast(err.message || 'Could not update album.', 'error'); }
    }));

    const addInput = container.querySelector('#md-add-files');
    container.querySelector('#md-upload-btn')?.addEventListener('click', () => addInput.click());
    addInput?.addEventListener('change', async () => {
      const list = Array.from(addInput.files || []).filter((f) => ALLOWED_TYPES.includes(f.type) && f.size <= MAX_PHOTO_BYTES);
      addInput.value = '';
      if (!list.length) { showToast('Please choose valid JPG, JPEG, PNG, or WEBP images under 10 MB.', 'error'); return; }
      const fd = new FormData();
      list.forEach((f) => { fd.append('files', f); fd.append('captions', ''); });
      try {
        await api.upload(`/api/memories/${m.id}/photos`, fd);
        showToast(`${list.length} photo${list.length > 1 ? 's' : ''} uploaded!`, 'success');
        await loadMetadataAndList();
        render();
      } catch (err) { showToast(err.message || 'Upload failed.', 'error'); }
    });

    container.querySelectorAll('[data-lb-idx]').forEach((el) => el.addEventListener('click', () => {
      openLightbox(m.photos, Number(el.getAttribute('data-lb-idx')), m.title);
    }));

    container.querySelectorAll('[data-cap-edit]').forEach((b) => b.addEventListener('click', async () => {
      const pid = b.getAttribute('data-cap-edit');
      const photo = m.photos.find((x) => x.id === pid);
      const next = prompt('Edit caption for this photograph:', photo?.caption || '');
      if (next === null) return;
      try {
        await api.put(`/api/memories/${m.id}/photos/${pid}`, { caption: next.trim() });
        showToast('Caption updated.', 'success');
        await loadMetadataAndList();
        render();
      } catch (err) { showToast(err.message || 'Could not update caption.', 'error'); }
    }));

    let replaceTargetId = null;
    const replaceInput = container.querySelector('#md-replace-input');
    container.querySelectorAll('[data-replace-ph]').forEach((b) => b.addEventListener('click', () => {
      replaceTargetId = b.getAttribute('data-replace-ph');
      replaceInput.click();
    }));
    replaceInput?.addEventListener('change', async () => {
      const f = replaceInput.files?.[0];
      replaceInput.value = '';
      if (!f || !replaceTargetId) return;
      const old = m.photos.find((x) => x.id === replaceTargetId);
      const fd = new FormData();
      fd.append('file', f);
      try {
        await api.upload(`/api/memories/${m.id}/photos/${replaceTargetId}/replace`, fd);
        if (old) invalidatePrivatePhoto(old.photoUrl);
        showToast('Photograph replaced.', 'success');
        await loadMetadataAndList();
        render();
      } catch (err) { showToast(err.message || 'Replace failed.', 'error'); }
    });

    container.querySelectorAll('[data-del-ph]').forEach((b) => b.addEventListener('click', async () => {
      const pid = b.getAttribute('data-del-ph');
      const old = m.photos.find((x) => x.id === pid);
      if (!(await confirmDelete({ title: 'Delete Photograph', message: 'Are you sure you want to delete this item?', detail: 'Only this photograph will be removed. The rest of your memory stays safe.', permanent: true }))) return;
      try {
        await api.delete(`/api/memories/${m.id}/photos/${pid}`);
        if (old) invalidatePrivatePhoto(old.photoUrl);
        showToast('Photograph deleted.', 'success');
        await loadMetadataAndList();
        render();
      } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
    }));
  };

  const renderTimelineTab = () => {
    const grouped = groupMemoriesForTimeline(memories);
    const totalPhotos = memories.reduce((s, x) => s + (x.photoCount || 0), 0);
    const favCount = memories.filter((x) => x.favorite).length;

    return `
      <div class="mem-hero-stats">
        <div class="card mem-stat-card"><span class="mem-stat-label">Memories Shown</span><span class="mem-stat-val">${memories.length}</span></div>
        <div class="card mem-stat-card"><span class="mem-stat-label">Photographs</span><span class="mem-stat-val">${totalPhotos}</span></div>
        <div class="card mem-stat-card"><span class="mem-stat-label">Albums</span><span class="mem-stat-val">${albums.length}</span></div>
        <div class="card mem-stat-card"><span class="mem-stat-label">Favorites</span><span class="mem-stat-val">${favCount}</span></div>
      </div>

      <div class="card mem-toolbar">
        <div class="mem-filter-grid">
          <input class="input" id="f-q" placeholder="Search title, story, people, place..." value="${escapeHtml(filters.q)}">
          <input class="input" id="f-date" type="date" value="${escapeHtml(filters.date)}" title="Exact date">
          <select class="select" id="f-month">
            <option value="">All months</option>
            ${MONTH_NAMES.map((mn, i) => `<option value="${i + 1}"${String(filters.month) === String(i + 1) ? ' selected' : ''}>${mn}</option>`).join('')}
          </select>
          <input class="input" id="f-year" type="number" min="1990" max="2100" placeholder="Year (e.g. 2027)" value="${escapeHtml(filters.year)}">
          <select class="select" id="f-cat">
            <option value="">All categories</option>
            ${categories.map((c) => `<option value="${escapeHtml(c)}"${filters.category === c ? ' selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div class="mem-filter-grid-secondary">
          <select class="select" id="f-album">
            <option value="">All albums</option>
            ${albums.map((a) => `<option value="${a.id}"${filters.albumId === a.id ? ' selected' : ''}>${escapeHtml(a.name)}</option>`).join('')}
          </select>
          <select class="select" id="f-tag">
            <option value="">All tags</option>
            ${tags.map((t) => `<option value="${t.id}"${filters.tagId === t.id ? ' selected' : ''}>#${escapeHtml(t.name)}</option>`).join('')}
          </select>
          <input class="input" id="f-people" placeholder="Filter by person..." value="${escapeHtml(filters.people)}">
          <input class="input" id="f-place" placeholder="Filter by place..." value="${escapeHtml(filters.place)}">
          <div class="row" style="gap:8px;flex-wrap:nowrap;">
            <button type="button" class="chip-toggle${filters.favoritesOnly ? ' active' : ''}" id="f-fav">${icon('heart')}<span>Favorites</span></button>
            <button type="button" class="btn btn-primary btn-sm" id="f-apply">${icon('search')}<span>Filter</span></button>
            ${hasActiveFilters() ? `<button type="button" class="btn btn-ghost btn-sm" id="f-reset">Clear</button>` : ''}
          </div>
        </div>
      </div>

      ${grouped.length ? grouped.map(([label, list]) => `
        <div class="mem-timeline-group">
          <h3 class="mem-group-heading"><span>${escapeHtml(label)}</span><span class="mem-group-count">${list.length}</span></h3>
          <div class="mem-card-grid">${list.map(renderMemoryCard).join('')}</div>
        </div>
      `).join('') : `
        <div class="card empty-state" style="padding:48px 24px;">
          ${icon('camera')}
          <strong>${hasActiveFilters() ? 'No memories match your current filters' : 'Your private memory book starts here'}</strong>
          <p class="text-muted">${hasActiveFilters() ? 'Try clearing or widening your search criteria.' : 'Record everyday wins, college days, trips, and special moments with private photos.'}</p>
          <button type="button" class="btn btn-primary" id="empty-add-mem" style="margin-top:8px;">${icon('plus')}<span>Create First Memory</span></button>
        </div>
      `}
    `;
  };

  const renderAlbumsTab = () => {
    if (selectedAlbumId && albumDetail) {
      return `
        <div class="card">
          <div class="row-between" style="margin-bottom:14px;">
            <div class="row" style="gap:10px;">
              <button type="button" class="btn btn-secondary btn-sm" id="alb-back">${icon('chevronLeft')}<span>All Albums</span></button>
              <div>
                <h3 class="card-title">${escapeHtml(albumDetail.name)}</h3>
                <p class="card-subtitle">${escapeHtml(albumDetail.description || 'Custom memory album')} · ${albumDetail.memories.length} memories</p>
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="alb-edit-cur">${icon('edit')}<span>Edit Album</span></button>
          </div>
          ${albumDetail.memories.length ? `<div class="mem-card-grid">${albumDetail.memories.map(renderMemoryCard).join('')}</div>`
            : `<div class="empty-state">${icon('folder')}<strong>This album is empty</strong><p class="text-muted">Open any memory and link it to this album without duplicating its photos.</p></div>`}
        </div>
      `;
    }

    return `
      <div class="row-between">
        <div><h3 style="font-size:1.1rem;">Photo Albums</h3><p class="text-muted" style="font-size:0.84rem;">Group memories into custom albums without duplicating image files.</p></div>
        <button type="button" class="btn btn-primary btn-sm" id="alb-create-btn">${icon('plus')}<span>New Album</span></button>
      </div>
      ${albums.length ? `
        <div class="mem-album-grid">
          ${albums.map((a) => `
            <article class="mem-album-card" data-open-alb="${a.id}">
              <div class="mem-album-cover">
                ${a.coverPhotoUrl ? `<img data-private-src="${escapeHtml(a.coverPhotoUrl)}" alt="${escapeHtml(a.name)}" loading="lazy">` : icon('images')}
              </div>
              <div class="mem-album-body">
                <strong>${escapeHtml(a.name)}</strong>
                ${a.description ? `<span class="text-secondary" style="font-size:0.82rem;">${escapeHtml(a.description)}</span>` : ''}
                <span class="text-muted" style="font-size:0.76rem;margin-top:4px;">${a.memoryCount} memories · ${a.photoCount} photos</span>
              </div>
            </article>
          `).join('')}
        </div>
      ` : `<div class="card empty-state">${icon('folder')}<strong>No custom albums yet</strong><p class="text-muted">Create albums like "2027 College Memories", "Friends", "Family", "Trips", or "Achievements".</p></div>`}
    `;
  };

  const renderRecapTab = () => {
    if (!recap) return `<div class="card" style="text-align:center;padding:30px;"><div class="spinner" style="margin:0 auto;"></div></div>`;
    const maxCount = Math.max(1, ...recap.months.map((m) => m.memoryCount));

    return `
      <div class="row-between">
        <div>
          <h3 style="font-size:1.15rem;">${recap.year} Memory Recap</h3>
          <p class="text-muted" style="font-size:0.84rem;">Built strictly from your saved entries and manually favorited moments.</p>
        </div>
        <div class="row" style="gap:8px;">
          <button type="button" class="btn-icon" id="recap-prev">${icon('chevronLeft')}</button>
          <strong style="min-width:56px;text-align:center;">${recap.year}</strong>
          <button type="button" class="btn-icon" id="recap-next">${icon('chevronRight')}</button>
        </div>
      </div>

      <div class="mem-hero-stats">
        <div class="card mem-stat-card"><span class="mem-stat-label">Total Memories</span><span class="mem-stat-val">${recap.totalMemories}</span></div>
        <div class="card mem-stat-card"><span class="mem-stat-label">Total Photos</span><span class="mem-stat-val">${recap.totalPhotos}</span></div>
        <div class="card mem-stat-card"><span class="mem-stat-label">Favorite Memories</span><span class="mem-stat-val">${recap.favoriteCount}</span></div>
        <div class="card mem-stat-card"><span class="mem-stat-label">Top Month</span><span class="mem-stat-val" style="font-size:1.25rem;">${recap.mostMemorableMonths.length ? escapeHtml(recap.mostMemorableMonths[0].monthName) : '—'}</span></div>
      </div>

      <div class="card">
        <div class="card-header"><div><h3 class="card-title">Entries by Month (${recap.year})</h3><p class="card-subtitle">Most memorable months ranked by number of saved entries.</p></div></div>
        <div class="mem-month-bars">
          ${recap.months.map((m) => `
            <div class="mem-month-col" title="${m.monthName}: ${m.memoryCount} memories, ${m.photoCount} photos">
              <strong>${m.memoryCount}</strong>
              <div class="mem-month-bar-wrap"><div class="mem-month-bar-fill" style="height:${Math.round((m.memoryCount / maxCount) * 100)}%;"></div></div>
              <span>${m.monthName.slice(0, 3)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div><h3 class="card-title">Your Favorite Memories</h3><p class="card-subtitle">Only memories you manually marked as favorite appear here.</p></div></div>
        ${recap.favoriteMemories.length ? `<div class="mem-card-grid">${recap.favoriteMemories.map(renderMemoryCard).join('')}</div>`
          : `<div class="empty-state">${icon('heart')}<strong>No favorites selected for ${recap.year}</strong><p class="text-muted">Click the heart icon on any memory to feature it in your yearly recap.</p></div>`}
      </div>

      ${recap.months.some((m) => m.highlights.length > 0) ? `
        <div class="card">
          <div class="card-header"><div><h3 class="card-title">Monthly Photo Highlights</h3></div></div>
          <div class="stack" style="gap:16px;">
            ${recap.months.filter((m) => m.highlights.length > 0).map((m) => `
              <div>
                <div class="row-between" style="margin-bottom:8px;">
                  <strong>${escapeHtml(m.monthName)} ${recap.year}</strong>
                  <span class="text-muted" style="font-size:0.78rem;">${m.memoryCount} memories · ${m.photoCount} photos</span>
                </div>
                <div class="mem-month-highlights">
                  ${m.highlights.map((ph, idx) => `<div class="mem-hl-thumb" data-recap-m="${m.month}" data-recap-i="${idx}"><img data-private-src="${escapeHtml(ph.photoUrl)}" alt="${escapeHtml(ph.caption || m.monthName)}" loading="lazy"></div>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;
  };

  const render = () => {
    if (selectedMemoryId) {
      renderDetailView();
      return;
    }

    container.innerHTML = `
      <section class="page-view">
        <div class="page-header">
          <div>
            <h1>Memories & Moments</h1>
            <p>Your private digital memory book — everyday stories, milestones, and photographs preserved for 2027 and beyond.</p>
          </div>
          <div class="row" style="gap:10px;">
            <div class="tabs">
              <button type="button" class="tab-btn${activeTab === 'timeline' ? ' active' : ''}" data-mtab="timeline">Timeline</button>
              <button type="button" class="tab-btn${activeTab === 'albums' ? ' active' : ''}" data-mtab="albums">Albums</button>
              <button type="button" class="tab-btn${activeTab === 'recap' ? ' active' : ''}" data-mtab="recap">Yearly Recap</button>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="mem-tags-btn">${icon('tag')}<span>Tags</span></button>
            <button type="button" class="btn btn-primary" id="mem-add-btn">${icon('plus')}<span>Add Memory</span></button>
          </div>
        </div>

        ${activeTab === 'timeline' ? renderTimelineTab() : (activeTab === 'albums' ? renderAlbumsTab() : renderRecapTab())}
      </section>
    `;

    hydratePrivateImages(container);

    container.querySelector('#mem-add-btn')?.addEventListener('click', () => openMemoryModal(null));
    container.querySelector('#mem-tags-btn')?.addEventListener('click', () => {
      const root = document.getElementById('modal-root');
      const renderTagsModal = () => {
        root.innerHTML = `<div class="modal-backdrop" id="mt-bg"><div class="modal-dialog" style="max-width:480px;">
          <div class="modal-header"><h3>Manage Custom Tags (${tags.length})</h3><button type="button" class="btn-icon" data-close>${icon('x')}</button></div>
          <form id="mt-add-form" class="row" style="gap:8px;margin-bottom:14px;">
            <input class="input" id="mt-new-name" required maxlength="60" placeholder="New tag name..." style="flex:1;">
            <input type="color" id="mt-new-col" class="color-picker-input" value="#EC4899" style="width:40px;height:36px;">
            <button type="submit" class="btn btn-primary btn-sm">${icon('plus')}<span>Add</span></button>
          </form>
          ${tags.length ? `<div class="kv-list">${tags.map((t) => `
            <div class="kv-row">
              <div class="row" style="gap:8px;"><span class="cat-dot" style="background:${escapeHtml(t.colorHex)};"></span><strong>#${escapeHtml(t.name)}</strong></div>
              <div class="item-actions">
                <button type="button" class="btn-icon" data-mt-edit="${t.id}" title="Rename tag">${icon('edit')}</button>
                <button type="button" class="btn-icon btn-icon-danger" data-mt-del="${t.id}" title="Delete tag">${icon('trash')}</button>
              </div>
            </div>`).join('')}</div>` : '<p class="text-muted">No custom tags yet.</p>'}
          <div class="modal-footer"><button type="button" class="btn btn-secondary" data-close>Done</button></div>
        </div></div>`;
        const close = () => { root.innerHTML = ''; };
        root.querySelector('#mt-bg')?.addEventListener('click', (e) => { if (e.target.id === 'mt-bg') close(); });
        root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
        root.querySelector('#mt-add-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api.post('/api/memory-tags', { name: root.querySelector('#mt-new-name').value.trim(), colorHex: root.querySelector('#mt-new-col').value });
            await loadMetadataAndList(); renderTagsModal(); render();
          } catch (err) { showToast(err.message || 'Could not create tag.', 'error'); }
        });
        root.querySelectorAll('[data-mt-edit]').forEach((b) => b.addEventListener('click', async () => {
          const t = tags.find((x) => x.id === b.getAttribute('data-mt-edit'));
          const next = prompt('Rename tag:', t?.name || '');
          if (!next || !next.trim()) return;
          try {
            await api.put(`/api/memory-tags/${t.id}`, { name: next.trim(), colorHex: t.colorHex });
            showToast('Tag updated!', 'success'); await loadMetadataAndList(); renderTagsModal(); render();
          } catch (err) { showToast(err.message || 'Update failed.', 'error'); }
        }));
        root.querySelectorAll('[data-mt-del]').forEach((b) => b.addEventListener('click', async () => {
          if (!(await confirmDelete({ title: 'Delete Tag', message: 'Are you sure you want to delete this item?', detail: 'Memories using this tag will remain safe.' }))) return;
          try {
            await api.delete(`/api/memory-tags/${b.getAttribute('data-mt-del')}`);
            showToast('Tag deleted.', 'success'); await loadMetadataAndList(); renderTagsModal(); render();
          } catch (err) { showToast(err.message || 'Delete failed.', 'error'); }
        }));
      };
      renderTagsModal();
    });
    container.querySelector('#empty-add-mem')?.addEventListener('click', () => openMemoryModal(null));

    container.querySelectorAll('[data-mtab]').forEach((b) => b.addEventListener('click', async () => {
      activeTab = b.getAttribute('data-mtab');
      selectedAlbumId = null;
      albumDetail = null;
      if (activeTab === 'recap') await loadRecap();
      render();
    }));

    // Filter controls
    const applyFilters = async () => {
      filters.q = container.querySelector('#f-q')?.value || '';
      filters.date = container.querySelector('#f-date')?.value || '';
      filters.month = container.querySelector('#f-month')?.value || '';
      filters.year = container.querySelector('#f-year')?.value || '';
      filters.category = container.querySelector('#f-cat')?.value || '';
      filters.albumId = container.querySelector('#f-album')?.value || '';
      filters.tagId = container.querySelector('#f-tag')?.value || '';
      filters.people = container.querySelector('#f-people')?.value || '';
      filters.place = container.querySelector('#f-place')?.value || '';
      await loadMetadataAndList();
      render();
    };
    container.querySelector('#f-apply')?.addEventListener('click', applyFilters);
    container.querySelector('#f-q')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') applyFilters(); });
    container.querySelector('#f-fav')?.addEventListener('click', async () => {
      filters.favoritesOnly = !filters.favoritesOnly;
      await loadMetadataAndList();
      render();
    });
    container.querySelector('#f-reset')?.addEventListener('click', async () => {
      Object.assign(filters, { q: '', date: '', month: '', year: '', category: '', albumId: '', tagId: '', people: '', place: '', favoritesOnly: false });
      await loadMetadataAndList();
      render();
    });

    // Memory card click + favorite toggle
    container.querySelectorAll('[data-toggle-fav]').forEach((b) => b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = b.getAttribute('data-toggle-fav');
      const next = b.getAttribute('data-fav-next') === 'true';
      try {
        await api.patch(`/api/memories/${id}/favorite`, { favorite: next });
        await loadMetadataAndList();
        if (selectedAlbumId) await loadAlbumDetail(selectedAlbumId);
        if (activeTab === 'recap') await loadRecap();
        render();
      } catch (err) { showToast(err.message || 'Could not update favorite.', 'error'); }
    }));
    container.querySelectorAll('[data-open-mem]').forEach((card) => card.addEventListener('click', () => {
      selectedMemoryId = card.getAttribute('data-open-mem');
      render();
    }));

    // Album actions
    container.querySelector('#alb-create-btn')?.addEventListener('click', () => openAlbumModal(null));
    container.querySelector('#alb-back')?.addEventListener('click', () => { selectedAlbumId = null; albumDetail = null; render(); });
    container.querySelector('#alb-edit-cur')?.addEventListener('click', () => {
      const a = albums.find((x) => x.id === selectedAlbumId);
      if (a) openAlbumModal(a);
    });
    container.querySelectorAll('[data-open-alb]').forEach((c) => c.addEventListener('click', async () => {
      selectedAlbumId = c.getAttribute('data-open-alb');
      await loadAlbumDetail(selectedAlbumId);
      render();
    }));

    // Recap actions
    container.querySelector('#recap-prev')?.addEventListener('click', async () => { recapYear--; await loadRecap(); render(); });
    container.querySelector('#recap-next')?.addEventListener('click', async () => { recapYear++; await loadRecap(); render(); });
    container.querySelectorAll('[data-recap-m]').forEach((el) => el.addEventListener('click', () => {
      const mo = Number(el.getAttribute('data-recap-m'));
      const i = Number(el.getAttribute('data-recap-i'));
      const mData = recap.months.find((x) => x.month === mo);
      if (mData) openLightbox(mData.highlights, i, `${mData.monthName} ${recap.year} Highlights`);
    }));
  };

  if (await loadMetadataAndList()) render();
}
