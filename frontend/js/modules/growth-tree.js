import { api } from '../api.js';
import { icon } from '../utils/icons.js';
import { escapeHtml } from '../utils/escape.js';

/**
 * Interactive 3D Growth Tree (pure offline 3D Canvas projection — zero CDN failure!)
 * Grows strictly according to real recorded progress from /api/growth-tree.
 */
export async function renderGrowthTree(container) {
  container.innerHTML = `<div class="page-view"><div class="card" style="text-align:center;padding:40px;"><div class="spinner" style="margin:0 auto 12px;"></div><p class="text-secondary">Computing your real Growth Tree...</p></div></div>`;

  let tree;
  try {
    tree = await api.get('/api/growth-tree');
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error">${icon('alertCircle')}<span>${escapeHtml(err.message || 'Could not load Growth Tree.')}</span></div>`;
    return;
  }

  const b = tree.breakdown;
  container.innerHTML = `
    <section class="page-view">
      <div class="page-header">
        <div>
          <h1>3D Growth Tree</h1>
          <p>Grows strictly from your real recorded tasks, Java learning, coding practice, active days, savings, goals, and achievements.</p>
        </div>
        <div class="row">
          <button type="button" class="btn btn-secondary btn-sm" id="gt-zoom-in">Zoom +</button>
          <button type="button" class="btn btn-secondary btn-sm" id="gt-zoom-out">Zoom −</button>
          <button type="button" class="btn btn-secondary btn-sm" id="gt-reset">Reset Camera</button>
        </div>
      </div>

      <div class="grid grid-2" style="align-items:start;">
        <div class="card" style="padding:14px;">
          <canvas id="growth-canvas" width="640" height="440" style="width:100%;height:420px;border-radius:12px;background:radial-gradient(circle at 50% 25%, rgba(var(--accent-rgb),0.16), var(--bg-app) 75%);cursor:grab;display:block;" aria-label="Interactive 3D Growth Tree"></canvas>
          <div class="row-between text-muted" style="font-size:0.75rem;margin-top:8px;padding:0 4px;">
            <span>Drag to rotate 360° · Scroll to zoom</span>
            <span>Stage ${tree.stageNumber}/5: <strong>${escapeHtml(tree.stageName)}</strong></span>
          </div>
        </div>

        <div class="stack">
          <div class="card">
            <div class="row-between" style="margin-bottom:10px;">
              <div>
                <span class="badge badge-accent">Stage ${tree.stageNumber} of 5</span>
                <h2 style="font-size:1.5rem;margin-top:6px;">${escapeHtml(tree.stageName)}</h2>
              </div>
              <div style="text-align:right;">
                <div class="stat-label">Growth Score</div>
                <div class="stat-value" style="color:var(--accent);">${tree.totalScore} pts</div>
              </div>
            </div>
            <div class="progress-track" style="height:10px;margin-bottom:6px;">
              <div class="progress-fill" style="width:${tree.progressToNextPct}%;"></div>
            </div>
            <div class="row-between text-muted" style="font-size:0.78rem;">
              <span>${tree.stageNumber === 5 ? 'Maximum stage reached!' : `${tree.nextStagePoints - tree.totalScore} pts to next stage`}</span>
              <span>${tree.progressToNextPct}%</span>
            </div>
          </div>

          <div class="card">
            <h2 class="card-title" style="margin-bottom:10px;">Real Progress Breakdown</h2>
            <div class="kv-list">
              <div class="kv-row"><span class="kv-key">Completed Tasks (${b.completedTasks.count})</span><span class="kv-val">+${b.completedTasks.points} pts</span></div>
              <div class="kv-row"><span class="kv-key">Java Topics Completed (${b.javaTopics.count})</span><span class="kv-val">+${b.javaTopics.points} pts</span></div>
              <div class="kv-row"><span class="kv-key">Coding Problems Solved (${b.codingProblems.count})</span><span class="kv-val">+${b.codingProblems.points} pts</span></div>
              <div class="kv-row"><span class="kv-key">Active Days (${b.activeDays.count})</span><span class="kv-val">+${b.activeDays.points} pts</span></div>
              <div class="kv-row"><span class="kv-key">Actual Savings (₹${b.savings.amount})</span><span class="kv-val">+${b.savings.points} pts</span></div>
              <div class="kv-row"><span class="kv-key">Completed Goals (${b.completedGoals.count})</span><span class="kv-val">+${b.completedGoals.points} pts</span></div>
              <div class="kv-row"><span class="kv-key">Unlocked Achievements (${b.achievements.count})</span><span class="kv-val">+${b.achievements.points} pts</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  // 3D Software Projection Engine on Canvas (clean, smooth, theme-reactive, disposable on route leave)
  const canvas = document.getElementById('growth-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const stage = tree.stageNumber;

  let yaw = 0.4;
  let pitch = 0.2;
  let zoom = 1.0;
  let dragging = false;
  let lastX = 0, lastY = 0;
  let animId = null;

  // Deterministic pseudo-random helper so tree geometry stays consistent per stage
  const seeded = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // Build 3D branch segments & foliage nodes based on stage 1..5
  const segments = [];
  const leaves = [];
  const particles = Array.from({ length: 18 + stage * 8 }, (_, i) => ({
    angle: seeded(i * 3) * Math.PI * 2,
    radius: 55 + seeded(i * 5) * 115,
    y: 20 + seeded(i * 7) * (60 + stage * 34),
    speed: 0.004 + seeded(i * 11) * 0.006,
    size: 1.8 + seeded(i * 13) * 2.2
  }));

  function addBranch(x, y, z, dx, dy, dz, len, thick, depth, maxDepth, seed) {
    const nx = x + dx * len;
    const ny = y + dy * len;
    const nz = z + dz * len;
    segments.push({ x1: x, y1: y, z1: z, x2: nx, y2: ny, z2: nz, thick });
    if (depth >= maxDepth) {
      if (stage >= 2) {
        const count = stage === 2 ? 2 : (stage === 3 ? 3 : 5);
        for (let k = 0; k < count; k++) {
          leaves.push({
            x: nx + (seeded(seed + k * 2) - 0.5) * (14 + stage * 5),
            y: ny + (seeded(seed + k * 3) - 0.3) * (14 + stage * 4),
            z: nz + (seeded(seed + k * 5) - 0.5) * (14 + stage * 5),
            r: 5 + seeded(seed + k * 7) * (5 + stage * 2.2),
            hue: k % 3 === 0 ? 'accent' : 'leaf'
          });
        }
      }
      return;
    }
    const children = stage === 2 ? 2 : (depth === 0 ? 3 : (stage >= 4 ? 3 : 2));
    for (let i = 0; i < children; i++) {
      const ang = (i / children) * Math.PI * 2 + seeded(seed + i) * 0.8;
      const spread = 0.42 + seeded(seed + i * 13) * 0.25;
      const ndx = dx * 0.62 + Math.cos(ang) * spread;
      const ndy = Math.max(0.45, dy * 0.82 + 0.12);
      const ndz = dz * 0.62 + Math.sin(ang) * spread;
      const mag = Math.hypot(ndx, ndy, ndz);
      addBranch(nx, ny, nz, ndx / mag, ndy / mag, ndz / mag, len * 0.72, thick * 0.64, depth + 1, maxDepth, seed * 17 + i * 31 + 7);
    }
  }

  if (stage >= 2) {
    const trunkLen = stage === 2 ? 42 : (stage === 3 ? 64 : (stage === 4 ? 78 : 92));
    const maxDepth = stage === 2 ? 1 : (stage === 3 ? 2 : (stage === 4 ? 3 : 3));
    addBranch(0, 0, 0, 0, 1, 0, trunkLen, 4 + stage * 2.2, 0, maxDepth, 13);
  }

  function project(x, y, z, sway) {
    const rx = x + sway * (y / 140);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const x1 = rx * cy - z * sy;
    const z1 = rx * sy + z * cy;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y2 = (y - 70) * cp - z1 * sp;
    const z2 = (y - 70) * sp + z1 * cp + 380;
    const scale = (360 * zoom) / Math.max(60, z2);
    return { sx: canvas.width / 2 + x1 * scale, sy: canvas.height / 2 + 24 - y2 * scale, scale, z: z2 };
  }

  let t = 0;
  function draw() {
    if (!document.body.contains(canvas)) return;
    t += 0.015;
    if (!dragging) yaw += 0.003;
    const sway = Math.sin(t) * (stage >= 3 ? 6 : 2);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3B82F6';
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 3D Ground disc
    const base = project(0, 0, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(base.sx, base.sy, 118 * base.scale, 36 * base.scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(16, 185, 129, 0.14)';
    ctx.fill();
    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(148, 163, 184, 0.2)';
    ctx.stroke();
    ctx.restore();

    if (stage === 1) {
      // Seed stage
      const p = project(0, 12, 0, 0);
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, 18 * p.scale, 13 * p.scale, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#92400E';
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      // Branches sorted back-to-front
      const projSegs = segments.map((s) => {
        const p1 = project(s.x1, s.y1, s.z1, sway);
        const p2 = project(s.x2, s.y2, s.z2, sway);
        return { p1, p2, thick: s.thick, z: (p1.z + p2.z) / 2 };
      }).sort((a, b) => b.z - a.z);

      for (const s of projSegs) {
        ctx.beginPath();
        ctx.moveTo(s.p1.sx, s.p1.sy);
        ctx.lineTo(s.p2.sx, s.p2.sy);
        ctx.lineWidth = Math.max(1.4, s.thick * s.p1.scale);
        ctx.lineCap = 'round';
        ctx.strokeStyle = isLight ? '#5C4033' : '#785A46';
        ctx.stroke();
      }

      // Canopy foliage sorted back-to-front
      const projLeaves = leaves.map((l) => ({ p: project(l.x, l.y, l.z, sway), r: l.r, hue: l.hue }))
        .sort((a, b) => b.p.z - a.p.z);
      for (const lf of projLeaves) {
        ctx.beginPath();
        ctx.arc(lf.p.sx, lf.p.sy, Math.max(2.5, lf.r * lf.p.scale), 0, Math.PI * 2);
        ctx.fillStyle = lf.hue === 'accent' ? accent : '#10B981';
        ctx.globalAlpha = 0.78;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Subtle ambient particles
    for (const pt of particles) {
      pt.angle += pt.speed;
      const px = Math.cos(pt.angle) * pt.radius;
      const pz = Math.sin(pt.angle) * pt.radius;
      const py = pt.y + Math.sin(t * 1.4 + pt.angle) * 6;
      const pr = project(px, py, pz, 0);
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, pt.size * pr.scale * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.45;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    animId = requestAnimationFrame(draw);
  }

  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.style.cursor = 'grabbing'; });
  window.addEventListener('pointerup', () => { dragging = false; canvas.style.cursor = 'grab'; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.01;
    pitch = Math.max(-0.2, Math.min(0.85, pitch + (e.clientY - lastY) * 0.008));
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.55, Math.min(1.75, zoom - e.deltaY * 0.001)); }, { passive: false });

  document.getElementById('gt-zoom-in')?.addEventListener('click', () => { zoom = Math.min(1.75, zoom + 0.15); });
  document.getElementById('gt-zoom-out')?.addEventListener('click', () => { zoom = Math.max(0.55, zoom - 0.15); });
  document.getElementById('gt-reset')?.addEventListener('click', () => { yaw = 0.4; pitch = 0.2; zoom = 1.0; });

  draw();
  return () => { if (animId) cancelAnimationFrame(animId); };
}
