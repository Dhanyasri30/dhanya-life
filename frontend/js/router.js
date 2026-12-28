import { ALL_ROUTES, BRAND } from './config.js';
import { setState, state } from './state.js';

let onRouteChange = null;

export function resolveRouteId(pathname = window.location.pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/dashboard';
  if (clean === '/' || clean === '/index.html') return 'dashboard';
  const match = ALL_ROUTES.find((r) => r.path === clean);
  return match ? match.id : 'dashboard';
}

export function getRouteMeta(routeId) {
  return ALL_ROUTES.find((r) => r.id === routeId) || ALL_ROUTES[0];
}

export function navigate(routeIdOrPath, { replace = false } = {}) {
  const [rawPath, rawSearch] = String(routeIdOrPath || '').split('?');
  const search = rawSearch ? `?${rawSearch}` : '';
  const meta = ALL_ROUTES.find((r) => r.id === rawPath || r.path === rawPath) || ALL_ROUTES[0];
  const targetUrl = `${meta.path}${search}`;
  if (window.location.pathname !== meta.path || window.location.search !== search) {
    const fn = replace ? 'replaceState' : 'pushState';
    window.history[fn]({ routeId: meta.id }, '', targetUrl);
  }
  if (state.mobileSidebarOpen) {
    setState({ mobileSidebarOpen: false });
  }
  setState({ currentRoute: meta.id });
  document.title = `${meta.label} — ${BRAND.name}`;
  if (onRouteChange) onRouteChange(meta);
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function initRouter(handler) {
  onRouteChange = handler;
  const initialId = resolveRouteId(window.location.pathname);
  const initialMeta = getRouteMeta(initialId);
  if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
    window.history.replaceState({ routeId: initialMeta.id }, '', initialMeta.path);
  }
  setState({ currentRoute: initialMeta.id });
  document.title = `${initialMeta.label} — ${BRAND.name}`;

  window.addEventListener('popstate', () => {
    const id = resolveRouteId(window.location.pathname);
    const meta = getRouteMeta(id);
    setState({ currentRoute: meta.id, mobileSidebarOpen: false });
    document.title = `${meta.label} — ${BRAND.name}`;
    if (onRouteChange) onRouteChange(meta);
  });

  if (onRouteChange) onRouteChange(initialMeta);
}
