/** Error thrown for every failed API call. `code` and `fields` come from the server's error shape. */
export class ApiError extends Error {
  constructor({ code, message, status = 0, fields = [] }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

const TIMEOUT_MS = 15_000;
let csrfToken = null;
let csrfRequest = null;
let unauthorizedHandler = () => {};

/** Registers what to do after a 401 on a call that needed a session. */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

export function setCsrfToken(token) {
  csrfToken = token ?? null;
}

async function timedFetch(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { credentials: 'include', ...options, signal: controller.signal });
  } catch (error) {
    const code = error.name === 'AbortError' ? 'timeout' : 'network';
    throw new ApiError({ code, message: code });
  } finally {
    clearTimeout(timer);
  }
}

async function loadCsrf(force = false) {
  if (csrfToken && !force) return csrfToken;
  csrfRequest ??= timedFetch('/api/auth/csrf')
    .then((res) => res.json())
    .then((body) => {
      csrfToken = body.csrfToken;
      return csrfToken;
    })
    .finally(() => {
      csrfRequest = null;
    });
  return csrfRequest;
}

async function parse(res) {
  if (res.status === 204) return null;
  const type = res.headers.get('content-type') ?? '';
  const body = type.includes('json') ? await res.json().catch(() => null) : await res.text();
  if (res.ok) return body;
  const error = body?.error ?? {};
  throw new ApiError({
    code: error.code ?? 'failed',
    message: error.message ?? 'Request failed',
    status: res.status,
    fields: error.fields ?? [],
  });
}

/**
 * Sends a request. Writes carry the CSRF token and are retried once with a fresh token after `csrf_invalid`.
 * Only GETs are retried after a network failure. A 401 on a call that was not a login calls the handler.
 */
export async function request(method, path, { body, form, auth = true } = {}) {
  const write = method !== 'GET';
  const send = async (forceCsrf) => {
    const headers = {};
    if (write) headers['x-csrf-token'] = await loadCsrf(forceCsrf);
    if (body !== undefined) headers['content-type'] = 'application/json';
    return timedFetch(path, {
      method,
      headers,
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
  };

  let res;
  try {
    res = await send(false);
  } catch (error) {
    if (method !== 'GET') throw error;
    res = await send(false);
  }
  if (write && res.status === 403) {
    const peek = await res
      .clone()
      .json()
      .catch(() => null);
    if (peek?.error?.code === 'csrf_invalid') res = await send(true);
  }
  try {
    const result = await parse(res);
    if (result?.csrfToken) csrfToken = result.csrfToken;
    return result;
  } catch (error) {
    if (error.status === 401 && auth) unauthorizedHandler(error);
    throw error;
  }
}

export const api = {
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { body, ...options }),
  put: (path, body, options) => request('PUT', path, { body, ...options }),
  patch: (path, body, options) => request('PATCH', path, { body, ...options }),
  delete: (path, options) => request('DELETE', path, options),
  upload: (path, form) => request('POST', path, { form }),
};
