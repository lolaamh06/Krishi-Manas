import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, onUnauthorized, setCsrfToken } from './client.js';
import { errorText, isOffline } from './errors.js';

const json = (status, body, headers = {}) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });

describe('api client', () => {
  let fetchMock;
  beforeEach(() => {
    setCsrfToken(null);
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends the CSRF token on writes and fetches it once', async () => {
    fetchMock.mockImplementation(async (url) =>
      url === '/api/auth/csrf' ? json(200, { csrfToken: 'tok' }) : json(200, { ok: true }),
    );
    await api.post('/api/x', { a: 1 });
    await api.post('/api/y', { a: 2 });
    const csrfCalls = fetchMock.mock.calls.filter(([url]) => url === '/api/auth/csrf');
    expect(csrfCalls).toHaveLength(1);
    const write = fetchMock.mock.calls.find(([url]) => url === '/api/x')[1];
    expect(write.headers['x-csrf-token']).toBe('tok');
    expect(write.credentials).toBe('include');
  });

  it('does not send a CSRF header on reads', async () => {
    fetchMock.mockResolvedValue(json(200, { ok: true }));
    await api.get('/api/x');
    expect(fetchMock.mock.calls[0][1].headers['x-csrf-token']).toBeUndefined();
  });

  it('refetches the token once after csrf_invalid and retries the write', async () => {
    setCsrfToken('stale');
    let writes = 0;
    fetchMock.mockImplementation(async (url) => {
      if (url === '/api/auth/csrf') return json(200, { csrfToken: 'fresh' });
      writes += 1;
      return writes === 1
        ? json(403, { error: { code: 'csrf_invalid', message: 'bad' } })
        : json(200, { done: true });
    });
    await expect(api.post('/api/x', {})).resolves.toEqual({ done: true });
    expect(writes).toBe(2);
  });

  it('maps server errors to ApiError with code and status', async () => {
    fetchMock.mockResolvedValue(
      json(400, { error: { code: 'validation_error', message: 'Bad field' } }),
    );
    const error = await api.get('/api/x').catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'validation_error', status: 400, message: 'Bad field' });
  });

  it('calls the unauthorized handler on 401 but not for calls that opt out', async () => {
    const handler = vi.fn();
    onUnauthorized(handler);
    fetchMock.mockResolvedValue(json(401, { error: { code: 'unauthorized', message: 'no' } }));
    await api.get('/api/x').catch(() => {});
    expect(handler).toHaveBeenCalledTimes(1);
    await api.get('/api/auth/me', { auth: false }).catch(() => {});
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('retries a safe GET once after a network failure, but never a write', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce(json(200, { ok: 1 }));
    await expect(api.get('/api/x')).resolves.toEqual({ ok: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    setCsrfToken('tok');
    fetchMock.mockReset();
    fetchMock.mockRejectedValue(new TypeError('offline'));
    const error = await api.post('/api/x', {}).catch((e) => e);
    expect(error.code).toBe('network');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns null for 204', async () => {
    setCsrfToken('tok');
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(api.delete('/api/x')).resolves.toBeNull();
  });
});

describe('error text', () => {
  const t = (key) => key;
  it('translates known codes and falls back to a generic message', () => {
    expect(errorText(t, { code: 'invalid_credentials' })).toBe('error.invalid_credentials');
    expect(errorText(t, { code: 'weird_server_thing' })).toBe('error.generic');
  });
  it('shows validation messages from the server', () => {
    expect(errorText(t, { code: 'validation_error', message: 'Phone must be 10 digits' })).toBe(
      'Phone must be 10 digits',
    );
  });
  it('knows when the device is offline', () => {
    expect(isOffline({ code: 'network' })).toBe(true);
    expect(isOffline({ code: 'forbidden' })).toBe(false);
  });
});
