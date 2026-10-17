import { getBoolEnv, getEnv } from '../config/runtimeEnv';

const TOKEN_STORAGE_KEY = 'cl.jwt.v1';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Resolves an endpoint key or path dynamically against the current runtime
 * `VITE_API_BASE_URL` (from `env.prod` / `window.__RUNTIME_CONFIG__` / `.env`).
 */
export function resolveApiUrl(endpointOrEnvKey, suffix = '') {
  const baseUrl = String(getEnv('VITE_API_BASE_URL', 'http://localhost:8000/api/v1')).replace(/\/+$/, '');
  const rawPath = endpointOrEnvKey.startsWith('VITE_')
    ? getEnv(endpointOrEnvKey, '/')
    : endpointOrEnvKey;

  if (/^https?:\/\//i.test(rawPath)) {
    return `${rawPath.replace(/\/+$/, '')}${suffix}`;
  }
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return `${baseUrl}${normalizedPath}${suffix}`;
}

export function isBackendEnabled() {
  const mode = String(getEnv('VITE_API_MODE', 'hybrid')).toLowerCase();
  return mode === 'remote' || mode === 'hybrid';
}

export function shouldFallbackToLocal() {
  const mode = String(getEnv('VITE_API_MODE', 'hybrid')).toLowerCase();
  if (mode === 'local') return true;
  if (mode === 'remote') return getBoolEnv('VITE_FALLBACK_TO_LOCAL', false);
  return getBoolEnv('VITE_FALLBACK_TO_LOCAL', true);
}

/**
 * Core HTTP dispatcher with timeout, bearer token injection, and structured response.
 */
export async function apiRequest(endpointOrEnvKey, { method = 'GET', body, suffix = '', headers = {} } = {}) {
  if (!isBackendEnabled()) {
    return { ok: false, skipped: true, reason: 'LOCAL_MODE' };
  }

  const url = resolveApiUrl(endpointOrEnvKey, suffix);
  const timeoutMs = Number(getEnv('VITE_API_TIMEOUT_MS', '8000')) || 8000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const token = getAuthToken();
  const reqHeaders = {
    Accept: 'application/json',
    'X-Enclave-Region': getEnv('VITE_ENCLAVE_REGION', 'IN-MUM-ENCLAVE-01'),
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  try {
    const res = await fetch(url, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);

    let data = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    if (!res.ok) {
      return { ok: false, status: res.status, error: data?.error || data?.message || res.statusText, data };
    }
    if (data?.token) {
      setAuthToken(data.token);
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      networkError: true,
      error: err?.name === 'AbortError' ? 'TIMEOUT' : err?.message || 'NETWORK_ERROR',
    };
  }
}

/**
 * High-level Backend API surface for VC & Associates CaseLogger.
 * Every call dynamically reads `env.prod` / runtime config at call time.
 */
export const backendApi = {
  bootstrap: () => apiRequest('VITE_BOOTSTRAP_ENDPOINT', { method: 'GET' }),

  login: (email, password) =>
    apiRequest('VITE_AUTH_LOGIN_ENDPOINT', {
      method: 'POST',
      body: { email, password },
    }),

  verifyMfa: (userId, code) =>
    apiRequest('VITE_AUTH_MFA_ENDPOINT', {
      method: 'POST',
      body: { userId, code },
    }),

  signup: (details) =>
    apiRequest('VITE_AUTH_SIGNUP_ENDPOINT', {
      method: 'POST',
      body: details,
    }),

  createCase: (caseRecord, pendingAssignIds = []) =>
    apiRequest('VITE_CASES_ENDPOINT', {
      method: 'POST',
      body: { caseRecord, pendingAssignIds },
    }),

  updateCase: (caseId, payload) =>
    apiRequest('VITE_CASES_ENDPOINT', {
      method: 'PATCH',
      suffix: `/${encodeURIComponent(caseId)}`,
      body: payload,
    }),

  setTeamMember: (caseId, payload) =>
    apiRequest('VITE_CASES_ENDPOINT', {
      method: 'POST',
      suffix: `/${encodeURIComponent(caseId)}/team`,
      body: payload,
    }),

  createRequest: (requestRecord) =>
    apiRequest('VITE_REQUESTS_ENDPOINT', {
      method: 'POST',
      body: requestRecord,
    }),

  decideRequest: (requestId, payload) =>
    apiRequest('VITE_REQUESTS_ENDPOINT', {
      method: 'POST',
      suffix: `/${encodeURIComponent(requestId)}/decide`,
      body: payload,
    }),

  updateUser: (userId, payload) =>
    apiRequest('VITE_USERS_ENDPOINT', {
      method: 'PATCH',
      suffix: `/${encodeURIComponent(userId)}`,
      body: payload,
    }),

  logDownload: (payload) =>
    apiRequest('VITE_DOCX_LOG_ENDPOINT', {
      method: 'POST',
      body: payload,
    }),

  updatePrefs: (userId, payload) =>
    apiRequest('VITE_PREFS_ENDPOINT', {
      method: 'PUT',
      suffix: `/${encodeURIComponent(userId)}`,
      body: payload,
    }),

  lookupRegistry: (query) =>
    apiRequest('VITE_REGISTRY_LOOKUP_ENDPOINT', {
      method: 'GET',
      suffix: `?q=${encodeURIComponent(query || '')}`,
    }),
};
