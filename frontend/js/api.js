import { API_BASE_URL } from './config.js';

const TOKEN_KEY = 'mode365_auth_token';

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

class ApiClientError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(method, path, body = null, options = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (!options.skipAuth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined
  });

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
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    if (res.status === 401 && !options.skipAuth) {
      setToken(null);
      if (!window.location.pathname.endsWith('/login') && !window.location.pathname.endsWith('/login.html')) {
        window.location.replace('/login');
      }
    }
    const msg = (data && data.message) || `Request failed (${res.status})`;
    throw new ApiClientError(msg, res.status, data && data.fieldErrors);
  }
  return data;
}

async function upload(method, path, formData) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: formData
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    if (res.status === 401) {
      setToken(null);
      if (!window.location.pathname.endsWith('/login') && !window.location.pathname.endsWith('/login.html')) {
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
  const res = await fetch(`${API_BASE_URL}${path}`, { method: 'GET', headers });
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
