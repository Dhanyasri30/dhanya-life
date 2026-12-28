import { api, getToken, setToken } from './api.js';
import { applyTheme, saveCachedTheme } from './theme-manager.js';
import { setState } from './state.js';

export async function loadSession() {
  const token = getToken();
  if (!token) {
    window.location.replace('/login');
    return null;
  }
  try {
    const session = await api.get('/api/auth/me');
    setState({ user: session.user, settings: session.settings });
    if (session.settings && session.settings.theme) {
      saveCachedTheme(session.settings.theme);
      applyTheme(session.settings.theme);
    }
    return session;
  } catch {
    setToken(null);
    window.location.replace('/login');
    return null;
  }
}

export async function logout() {
  try {
    await api.post('/api/auth/logout', {});
  } catch {}
  setToken(null);
  setState({ user: null, settings: null });
  window.location.replace('/login');
}
