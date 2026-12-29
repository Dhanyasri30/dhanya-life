import { loadSession } from './auth.js';
import { initRouter } from './router.js';
import { state, setState, getStoredNavState, subscribe } from './state.js';
import { renderSidebar, syncShellClasses } from './components/sidebar.js';
import { renderHeader } from './components/header.js';
import { escapeHtml } from './utils/escape.js';

const MODULE_LOADERS = {
  dashboard: () => import('./modules/dashboard.js').then((m) => m.renderDashboard),
  'my-day': () => import('./modules/my-day.js').then((m) => m.renderMyDay),
  routine: () => import('./modules/routine.js').then((m) => m.renderRoutine),
  tasks: () => import('./modules/tasks.js').then((m) => m.renderTasks),
  'java-studio': () => import('./modules/java-studio.js').then((m) => m.renderJavaStudio),
  'coding-practice': () => import('./modules/coding-practice.js').then((m) => m.renderCodingPractice),
  'learning-roadmap': () => import('./modules/learning-roadmap.js').then((m) => m.renderLearningRoadmap),
  health: () => import('./modules/health.js').then((m) => m.renderHealth),
  water: () => import('./modules/water.js').then((m) => m.renderWater),
  sleep: () => import('./modules/sleep.js').then((m) => m.renderSleep),
  weight: () => import('./modules/weight.js').then((m) => m.renderWeight),
  finance: () => import('./modules/finance.js').then((m) => m.renderFinance),
  savings: () => import('./modules/savings.js').then((m) => m.renderSavings),
  calendar: () => import('./modules/calendar.js').then((m) => m.renderCalendar),
  'goals-habits': () => import('./modules/goals-habits.js').then((m) => m.renderGoalsHabits),
  journal: () => import('./modules/journal.js').then((m) => m.renderJournal),
  memories: () => import('./modules/memories.js').then((m) => m.renderMemories),
  motivation: () => import('./modules/motivation.js').then((m) => m.renderMotivation),
  streaks: () => import('./modules/streaks.js').then((m) => m.renderStreaks),
  rewards: () => import('./modules/rewards.js').then((m) => m.renderRewards),
  achievements: () => import('./modules/achievements.js').then((m) => m.renderAchievements),
  analytics: () => import('./modules/analytics.js').then((m) => m.renderAnalytics),
  'growth-tree': () => import('./modules/growth-tree.js').then((m) => m.renderGrowthTree),
  'theme-settings': () => import('./modules/theme-settings.js').then((m) => m.renderThemeSettings),
  settings: () => import('./modules/settings.js').then((m) => m.renderSettings),
  profile: () => import('./modules/profile.js').then((m) => m.renderProfile),
  'backup-export': () => import('./modules/backup-export.js').then((m) => m.renderBackupExport),
  trash: () => import('./modules/trash.js').then((m) => m.renderTrash)
};

const moduleCache = new Map();
let activeRenderToken = 0;

async function resolveModuleRenderer(routeId) {
  if (moduleCache.has(routeId)) return moduleCache.get(routeId);
  const loader = MODULE_LOADERS[routeId];
  const renderer = loader
    ? await loader()
    : (await import('./modules/planned-module.js')).renderPlannedModule;
  if (typeof renderer !== 'function') {
    throw new Error(`Module "${routeId}" failed to export a renderer.`);
  }
  moduleCache.set(routeId, renderer);
  return renderer;
}

async function renderWorkspace(meta) {
  const workspace = document.getElementById('workspace');
  if (!workspace) return;

  renderSidebar();
  renderHeader();
  syncShellClasses();

  const token = ++activeRenderToken;
  const cached = moduleCache.get(meta.id);
  if (!cached) {
    workspace.innerHTML = `
      <div class="page-view">
        <div class="card" style="text-align:center;padding:40px;">
          <div class="spinner" style="margin:0 auto 12px;"></div>
          <p class="text-secondary">Loading ${escapeHtml(meta.label)}...</p>
        </div>
      </div>
    `;
  }

  try {
    const renderer = cached || await resolveModuleRenderer(meta.id);
    if (token !== activeRenderToken) return;
    if (MODULE_LOADERS[meta.id]) {
      await renderer(workspace);
    } else {
      await renderer(workspace, meta);
    }
  } catch (err) {
    if (token !== activeRenderToken) return;
    console.error(`Failed to load module "${meta.id}":`, err);
    workspace.innerHTML = `
      <div class="page-view">
        <div class="card" style="text-align:center;padding:36px;">
          <h3 style="margin-bottom:8px;">Could not load ${escapeHtml(meta.label)}</h3>
          <p class="text-secondary" style="max-width:420px;margin:0 auto 16px;">${escapeHtml((err && err.message) || 'Please check your connection and try again.')}</p>
          <button type="button" class="btn btn-primary btn-sm" id="module-retry-btn">Retry</button>
        </div>
      </div>
    `;
    workspace.querySelector('#module-retry-btn')?.addEventListener('click', () => {
      moduleCache.delete(meta.id);
      renderWorkspace(meta);
    });
  }
}

function showBootState({ title, message, showRetry = true, showLogin = true }) {
  const loader = document.getElementById('boot-loader');
  if (!loader) return;
  loader.classList.remove('hidden');
  loader.innerHTML = `
    <img src="/assets/icons/logo.svg" alt="DHANYA" width="52" height="52">
    <h2 style="font-size:1.25rem;margin-top:8px;">${escapeHtml(title)}</h2>
    <p style="max-width:440px;text-align:center;color:var(--text-secondary);font-size:0.9rem;line-height:1.5;">${escapeHtml(message)}</p>
    <div class="row" style="margin-top:12px;gap:10px;justify-content:center;flex-wrap:wrap;">
      ${showLogin ? '<a href="/login" class="btn btn-primary btn-sm">Go to Sign In</a>' : ''}
      ${showRetry ? '<button type="button" class="btn btn-secondary btn-sm" id="boot-retry-btn">Retry</button>' : ''}
    </div>
  `;
  loader.querySelector('#boot-retry-btn')?.addEventListener('click', () => window.location.reload());
}

function startColdStartBootHints() {
  const loader = document.getElementById('boot-loader');
  if (!loader) return () => {};

  const statusEl = loader.querySelector('span');
  let hintEl = loader.querySelector('#boot-cold-hint');
  if (!hintEl) {
    hintEl = document.createElement('div');
    hintEl.id = 'boot-cold-hint';
    hintEl.style.cssText = 'max-width:440px;text-align:center;color:var(--text-secondary);font-size:0.84rem;line-height:1.45;margin-top:4px;min-height:18px;';
    loader.appendChild(hintEl);
  }
  if (statusEl) statusEl.textContent = 'Verifying your DHANYA session...';

  const t1 = setTimeout(() => {
    if (statusEl) statusEl.textContent = 'Waking up DHANYA server...';
    if (hintEl) hintEl.textContent = 'Connecting to PostgreSQL backend. Almost ready...';
  }, 3000);

  const t2 = setTimeout(() => {
    if (statusEl) statusEl.textContent = 'Server is starting up (cold start)...';
    if (hintEl) {
      hintEl.innerHTML = `
        <p style="margin:0 0 10px;">Free-tier Render servers sleep when idle — the first load can take up to 50 seconds.</p>
        <div class="row" style="justify-content:center;gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm" id="boot-wait-retry">Retry</button>
          <a href="/login" class="btn btn-secondary btn-sm">Go to Sign In</a>
        </div>
      `;
      hintEl.querySelector('#boot-wait-retry')?.addEventListener('click', () => window.location.reload());
    }
  }, 10000);

  return () => {
    clearTimeout(t1);
    clearTimeout(t2);
  };
}

async function bootstrap() {
  let stopBootHints = () => {};
  try {
    const storedNav = getStoredNavState();
    if (storedNav) {
      setState({
        sidebarCollapsed: !!storedNav.sidebarCollapsed,
        expandedGroups: { ...state.expandedGroups, ...(storedNav.expandedGroups || {}) }
      });
    }

    stopBootHints = startColdStartBootHints();
    const { session, redirected, reason, error } = await loadSession();
    stopBootHints();
    if (redirected) return;
    if (!session) {
      if (reason === 'error') {
        const msg = (error && error.message) || 'Unable to verify your session with the backend server.';
        showBootState({ title: 'Could not connect to DHANYA', message: msg, showRetry: true, showLogin: true });
      } else {
        showBootState({ title: 'Sign in to DHANYA', message: 'Please sign in to continue to your personal workspace.', showRetry: false, showLogin: true });
      }
      return;
    }

    document.getElementById('sidebar-backdrop')?.addEventListener('click', () => {
      setState({ mobileSidebarOpen: false });
    });

    subscribe(() => syncShellClasses());

    document.getElementById('boot-loader')?.classList.add('hidden');
    document.getElementById('app-shell')?.classList.remove('hidden');

    initRouter(renderWorkspace);

    // Register PWA Service Worker with updateViaCache: 'none'
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
    window.addEventListener('offline', () => {
      import('./utils/toast.js').then(({ showToast }) => showToast('You are offline. Viewing cached app shell.', 'info', 4500));
    });
    window.addEventListener('online', () => {
      import('./utils/toast.js').then(({ showToast }) => showToast('Back online! Connected to DHANYA.', 'success', 3000));
    });
  } catch (err) {
    stopBootHints();
    console.error('DHANYA startup error:', err);
    showBootState({
      title: 'Startup issue detected',
      message: (err && err.message) || 'An unexpected error occurred while starting DHANYA.',
      showRetry: true,
      showLogin: true
    });
  }
}

bootstrap();
