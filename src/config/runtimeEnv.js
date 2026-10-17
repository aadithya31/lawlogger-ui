/**
 * Runtime Environment Loader (`src/config/runtimeEnv.js`)
 *
 * Ensures that even AFTER building the production bundle or Docker image,
 * changing values in `env.prod` (or container environment variables injected
 * into `/env-config.js`) takes effect immediately at runtime without a rebuild.
 *
 * Resolution Priority (Highest -> Lowest):
 *   1. Live-parsed `/env.prod` fetched at runtime with `cache: 'no-store'`
 *   2. `window.__RUNTIME_CONFIG__` injected by `docker-entrypoint.sh` (`/env-config.js`)
 *   3. Build-time Vite `import.meta.env` (`.env`)
 *   4. Default fallback values
 */

const DEFAULT_ENV = {
  VITE_API_MODE: 'hybrid',
  VITE_FALLBACK_TO_LOCAL: 'true',
  VITE_API_BASE_URL: 'http://localhost:8080/api/v1',
  VITE_API_TIMEOUT_MS: '8000',
  VITE_AUTH_LOGIN_ENDPOINT: '/auth/login',
  VITE_AUTH_MFA_ENDPOINT: '/auth/mfa/verify',
  VITE_AUTH_SIGNUP_ENDPOINT: '/auth/signup',
  VITE_BOOTSTRAP_ENDPOINT: '/enclave/bootstrap',
  VITE_CASES_ENDPOINT: '/cases',
  VITE_REQUESTS_ENDPOINT: '/requests',
  VITE_USERS_ENDPOINT: '/users',
  VITE_AUDIT_ENDPOINT: '/audit',
  VITE_NOTIFICATIONS_ENDPOINT: '/notifications',
  VITE_PREFS_ENDPOINT: '/notifications/preferences',
  VITE_DOCX_LOG_ENDPOINT: '/documents/download-alert',
  VITE_REGISTRY_LOOKUP_ENDPOINT: '/registry/federated-lookup',
  VITE_ENCLAVE_REGION: 'IN-MUM-ENCLAVE-01',
  VITE_ENABLE_DEV_ROLE_SWITCHER: 'true',
};

const listeners = new Set();

/**
 * Parse standard `.env` / `env.prod` text content into a key-value map.
 */
export function parseDotEnv(rawText = '') {
  const result = {};
  const lines = String(rawText).split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const cleaned = line.startsWith('export ') ? line.slice(7).trim() : line;
    const eqIdx = cleaned.indexOf('=');
    if (eqIdx === -1) continue;
    const key = cleaned.slice(0, eqIdx).trim();
    let val = cleaned.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    } else {
      const commentIdx = val.indexOf(' #');
      if (commentIdx !== -1) val = val.slice(0, commentIdx).trim();
    }
    if (key) result[key] = val;
  }
  return result;
}

/**
 * Returns the merged configuration object at any point in time.
 */
export function getRuntimeConfig() {
  const buildEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const winConfig = typeof window !== 'undefined' && window.__RUNTIME_CONFIG__ ? window.__RUNTIME_CONFIG__ : {};

  const merged = { ...DEFAULT_ENV };

  for (const [k, v] of Object.entries(buildEnv)) {
    if (k.startsWith('VITE_') && v !== undefined && v !== '') {
      merged[k] = String(v);
    }
  }

  for (const [k, v] of Object.entries(winConfig)) {
    if (v !== undefined && v !== null && v !== '') {
      merged[k] = String(v);
    }
  }

  return merged;
}

/**
 * Read a single configuration value (supports both `VITE_FOO` and `FOO`).
 */
export function getEnv(key, fallback = '') {
  const cfg = getRuntimeConfig();
  const normalizedKey = key.startsWith('VITE_') ? key : `VITE_${key}`;
  if (cfg[key] !== undefined && cfg[key] !== '') return cfg[key];
  if (cfg[normalizedKey] !== undefined && cfg[normalizedKey] !== '') return cfg[normalizedKey];
  return fallback;
}

export function getBoolEnv(key, fallback = false) {
  const v = String(getEnv(key, String(fallback))).trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

/**
 * Fetches `/env.prod` at runtime with `cache: 'no-store'` so any post-build or
 * post-image edits to `env.prod` are immediately reflected without rebuilding.
 */
export async function loadRuntimeEnv() {
  if (typeof window === 'undefined') return getRuntimeConfig();
  window.__RUNTIME_CONFIG__ = window.__RUNTIME_CONFIG__ || {};

  try {
    const res = await fetch(`/env.prod?_t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'text/plain' },
    });
    if (res.ok) {
      const text = await res.text();
      // Guard against SPA HTML fallback when /env.prod is not present
      if (text && !text.trim().toLowerCase().startsWith('<!doctype html')) {
        const parsed = parseDotEnv(text);
        if (Object.keys(parsed).length > 0) {
          window.__RUNTIME_CONFIG__ = {
            ...window.__RUNTIME_CONFIG__,
            ...parsed,
            __SOURCE__: 'runtime:/env.prod',
            __LOADED_AT__: new Date().toISOString(),
          };
          for (const fn of listeners) fn(getRuntimeConfig());
        }
      }
    }
  } catch {
    // Gracefully continue with window.__RUNTIME_CONFIG__ / import.meta.env
  }

  return getRuntimeConfig();
}

export function subscribeRuntimeEnv(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
