import { api, getToken, setToken, isAuthPage } from './api.js';
import { applyTheme, saveCachedTheme } from './theme-manager.js';
import { setState } from './state.js';

const REDIRECT_GUARD_KEY = 'dhanya_login_redirect_ts';

function safeRedirectToLogin() {
  // Never loop if the hosting server mistakenly served index.html for /login
  if (isAuthPage()) return false;
  try {
    const last = Number(sessionStorage.getItem(REDIRECT_GUARD_KEY) || 0);
    const now = Date.now();
    if (now - last < 2500) {
      sessionStorage.removeItem(REDIRECT_GUARD_KEY);
      return false;
    }
    sessionStorage.setItem(REDIRECT_GUARD_KEY, String(now));
  } catch {}
  window.location.replace('/login');
  return true;
}

export async function loadSession() {
  const token = getToken();
  if (!token) {
    const redirected = safeRedirectToLogin();
    return { session: null, redirected, reason: 'unauthenticated' };
  }
  try {
    const session = await api.get('/api/auth/me', { noRedirect: true, timeoutMs: 60000 });
    if (!session || !session.user) {
      throw new Error('Invalid session payload.');
    }
    try { sessionStorage.removeItem(REDIRECT_GUARD_KEY); } catch {}
    setState({ user: session.user, settings: session.settings });
    if (session.settings && session.settings.theme) {
      saveCachedTheme(session.settings.theme);
      applyTheme(session.settings.theme);
    }
    return { session, redirected: false, reason: null };
  } catch (err) {
    if (err && (err.status === 401 || err.status === 403)) {
      setToken(null);
      const redirected = safeRedirectToLogin();
      return { session: null, redirected, reason: 'expired' };
    }
    return { session: null, redirected: false, reason: 'error', error: err };
  }
}

export async function logout() {
  try {
    await api.post('/api/auth/logout', {}, { noRedirect: true, timeoutMs: 5000 });
  } catch {}
  setToken(null);
  setState({ user: null, settings: null });
  window.location.replace('/login');
}
