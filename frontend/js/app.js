import { loadSession } from './auth.js';
import { initRouter } from './router.js';
import { api } from './api.js';
import { state, setState, getStoredNavState, subscribe } from './state.js';
import { renderSidebar, syncShellClasses } from './components/sidebar.js';
import { renderHeader } from './components/header.js';
import { renderDashboard } from './modules/dashboard.js';
import { renderMyDay } from './modules/my-day.js';
import { renderRoutine } from './modules/routine.js';
import { renderTasks } from './modules/tasks.js';
import { renderJavaStudio } from './modules/java-studio.js';
import { renderCodingPractice } from './modules/coding-practice.js';
import { renderLearningRoadmap } from './modules/learning-roadmap.js';
import { renderWater } from './modules/water.js';
import { renderHealth } from './modules/health.js';
import { renderSleep } from './modules/sleep.js';
import { renderWeight } from './modules/weight.js';
import { renderFinance } from './modules/finance.js';
import { renderSavings } from './modules/savings.js';
import { renderCalendar } from './modules/calendar.js';
import { renderGoalsHabits } from './modules/goals-habits.js';
import { renderJournal } from './modules/journal.js';
import { renderMemories } from './modules/memories.js';
import { renderMotivation } from './modules/motivation.js';
import { renderStreaks } from './modules/streaks.js';
import { renderRewards } from './modules/rewards.js';
import { renderAchievements } from './modules/achievements.js';
import { renderAnalytics } from './modules/analytics.js';
import { renderGrowthTree } from './modules/growth-tree.js';
import { renderThemeSettings } from './modules/theme-settings.js';
import { renderSettings } from './modules/settings.js';
import { renderProfile } from './modules/profile.js';
import { renderBackupExport } from './modules/backup-export.js';
import { renderTrash } from './modules/trash.js';
import { renderPlannedModule } from './modules/planned-module.js';
import { escapeHtml } from './utils/escape.js';

function renderWorkspace(meta) {
  const workspace = document.getElementById('workspace');
  if (!workspace) return;

  renderSidebar();
  renderHeader();
  syncShellClasses();

  switch (meta.id) {
    case 'dashboard':
      renderDashboard(workspace);
      break;
    case 'my-day':
      renderMyDay(workspace);
      break;
    case 'routine':
      renderRoutine(workspace);
      break;
    case 'tasks':
      renderTasks(workspace);
      break;
    case 'java-studio':
      renderJavaStudio(workspace);
      break;
    case 'coding-practice':
      renderCodingPractice(workspace);
      break;
    case 'learning-roadmap':
      renderLearningRoadmap(workspace);
      break;
    case 'health':
      renderHealth(workspace);
      break;
    case 'water':
      renderWater(workspace);
      break;
    case 'sleep':
      renderSleep(workspace);
      break;
    case 'weight':
      renderWeight(workspace);
      break;
    case 'finance':
      renderFinance(workspace);
      break;
    case 'savings':
      renderSavings(workspace);
      break;
    case 'calendar':
      renderCalendar(workspace);
      break;
    case 'goals-habits':
      renderGoalsHabits(workspace);
      break;
    case 'journal':
      renderJournal(workspace);
      break;
    case 'memories':
      renderMemories(workspace);
      break;
    case 'motivation':
      renderMotivation(workspace);
      break;
    case 'streaks':
      renderStreaks(workspace);
      break;
    case 'rewards':
      renderRewards(workspace);
      break;
    case 'achievements':
      renderAchievements(workspace);
      break;
    case 'analytics':
      renderAnalytics(workspace);
      break;
    case 'growth-tree':
      renderGrowthTree(workspace);
      break;
    case 'theme-settings':
      renderThemeSettings(workspace);
      break;
    case 'settings':
      renderSettings(workspace);
      break;
    case 'profile':
      renderProfile(workspace);
      break;
    case 'backup-export':
      renderBackupExport(workspace);
      break;
    case 'trash':
      renderTrash(workspace);
      break;
    default:
      renderPlannedModule(workspace, meta);
      break;
  }
}

function showBootState({ title, message, showRetry = true, showLogin = true }) {
  const loader = document.getElementById('boot-loader');
  if (!loader) return;
  loader.classList.remove('hidden');
  loader.innerHTML = `
    <img src="/assets/icons/logo.svg" alt="DHANYA" width="52" height="52">
    <h2 style="font-size:1.25rem;margin-top:8px;">${escapeHtml(title)}</h2>
    <p style="max-width:420px;text-align:center;color:var(--text-secondary);font-size:0.9rem;line-height:1.5;">${escapeHtml(message)}</p>
    <div class="row" style="margin-top:12px;gap:10px;justify-content:center;">
      ${showLogin ? '<a href="/login.html" class="btn btn-primary btn-sm">Go to Sign In</a>' : ''}
      ${showRetry ? '<button type="button" class="btn btn-secondary btn-sm" id="boot-retry-btn">Retry</button>' : ''}
    </div>
  `;
  loader.querySelector('#boot-retry-btn')?.addEventListener('click', () => window.location.reload());
}

async function bootstrap() {
  try {
    const storedNav = getStoredNavState();
    if (storedNav) {
      setState({
        sidebarCollapsed: !!storedNav.sidebarCollapsed,
        expandedGroups: { ...state.expandedGroups, ...(storedNav.expandedGroups || {}) }
      });
    }

    const { session, redirected, reason, error } = await loadSession();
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

    // Fetch public backend health status in the background without blocking startup
    api.get('/api/health', { skipAuth: true, noRedirect: true, timeoutMs: 5000 })
      .then((health) => setState({ apiHealth: health }))
      .catch(() => {});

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
