/**
 * Centralized reactive application state
 */
const initialState = {
  user: null,
  settings: null,
  currentRoute: 'dashboard',
  sidebarCollapsed: false,
  expandedGroups: {
    main: true,
    productivity: true,
    memories: true,
    learning: true,
    wellness: true,
    finance: true,
    gamification: false,
    insights: true,
    system: true
  },
  mobileSidebarOpen: false,
  apiHealth: null
};

const listeners = new Set();

export const state = { ...initialState };

export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach((fn) => {
    try { fn(state); } catch (err) { console.error('State listener error:', err); }
  });
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getStoredNavState() {
  try {
    const raw = localStorage.getItem('mode365_nav_state');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function persistNavState() {
  try {
    localStorage.setItem('mode365_nav_state', JSON.stringify({
      sidebarCollapsed: state.sidebarCollapsed,
      expandedGroups: state.expandedGroups
    }));
  } catch {}
}
