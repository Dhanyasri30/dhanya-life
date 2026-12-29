import { API_BASE_URL, IS_LOCAL_HOST } from './config.js';

const TOKEN_KEY = 'mode365_auth_token';
const DEFAULT_TIMEOUT_MS = 60000;

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export function isAuthPage(pathname = window.location.pathname) {
  const clean = String(pathname || '').replace(/\/+$/, '');
  return clean === '/login' || clean === '/login.html' || clean === '/register' || clean === '/register.html';
}

export class ApiClientError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function fetchWithTimeout(url, init, timeoutMs = DEFAULT_TIMEOUT_MS, externalSignal = null) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      const abortErr = new ApiClientError('Request cancelled.', 0);
      abortErr.aborted = true;
      throw abortErr;
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      if (!timedOut && externalSignal && externalSignal.aborted) {
        const abortErr = new ApiClientError('Request cancelled.', 0);
        abortErr.aborted = true;
        throw abortErr;
      }
      throw new ApiClientError('Request timed out. The backend server may be waking up (first request can take ~50s) or offline.', 504);
    }
    throw new ApiClientError('Unable to reach the server. Please check your connection or API URL.', 0);
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
  }
}

async function request(method, path, body = null, options = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (!options.skipAuth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetchWithTimeout(
    `${API_BASE_URL}${path}`,
    {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined
    },
    options.timeoutMs || DEFAULT_TIMEOUT_MS,
    options.signal || null
  );

  if (options.raw) {
    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        msg = err.message || msg;
      } catch {}
      throw new ApiClientError(msg, res.status);
    }
    return res;
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    if (res.status === 401 && !options.skipAuth && !options.noRedirect) {
      setToken(null);
      if (!isAuthPage()) {
        window.location.replace('/login');
      }
    }
    let msg = data && data.message;
    if (!msg) {
      if (res.status === 404 && !API_BASE_URL && !IS_LOCAL_HOST && String(path).startsWith('/api/')) {
        msg = 'Backend API is not connected (HTTP 404). The Spring Boot backend must be deployed separately and configured via API_BASE_URL or a /api/* rewrite in vercel.json.';
      } else if (res.status === 404 && String(path).startsWith('/api/auth/')) {
        msg = 'Authentication endpoint not found on the configured backend server (HTTP 404). Verify API_BASE_URL.';
      } else if (res.status === 404) {
        msg = 'The requested record or endpoint was not found (HTTP 404).';
      } else if (res.status === 502 || res.status === 503 || res.status === 504) {
        msg = 'The DHANYA backend server is temporarily unavailable or starting up. Please try again in a moment.';
      } else {
        msg = `Request failed (${res.status})`;
      }
    }
    throw new ApiClientError(msg, res.status, data && data.fieldErrors);
  }

  // Guard against misconfigured SPA rewrites returning HTML 200 for /api/* requests
  if (res.status !== 204 && !isJson) {
    throw new ApiClientError('API returned an unexpected non-JSON response. Please check your backend API configuration.', 502);
  }
  return data;
}

async function upload(method, path, formData) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: formData
  }, 60000);

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => null) : null;
  if (!res.ok) {
    if (res.status === 401) {
      setToken(null);
      if (!isAuthPage()) {
        window.location.replace('/login');
      }
    }
    const msg = (data && data.message) || `Upload failed (${res.status})`;
    throw new ApiClientError(msg, res.status, data && data.fieldErrors);
  }
  return data;
}

async function fetchBlob(path) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetchWithTimeout(`${API_BASE_URL}${path}`, { method: 'GET', headers }, 45000);
  if (!res.ok) {
    throw new ApiClientError(`Could not load media (${res.status})`, res.status);
  }
  return res.blob();
}

export const api = {
  get: (path, opts) => request('GET', path, null, opts),
  post: (path, body, opts) => request('POST', path, body, opts),
  put: (path, body, opts) => request('PUT', path, body, opts),
  patch: (path, body, opts) => request('PATCH', path, body, opts),
  delete: (path, body, opts) => request('DELETE', path, body, opts),
  upload: (path, formData, method = 'POST') => upload(method, path, formData),
  fetchBlob
};
