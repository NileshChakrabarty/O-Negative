import { describe, expect, it, vi } from 'vitest';
import { ApiError, describeError, request } from '@/lib/api';

describe('api client', () => {
  it('turns HTTP errors into ApiError with the server detail', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ detail: 'Donor not found' }), { status: 404 }));
    await expect(request('/x')).rejects.toMatchObject({ kind: 'http', status: 404, message: 'Donor not found' });
  });

  it('reports network failures as network errors, not success', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const err = (await request("/x").catch((e: unknown) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.kind).toBe('network');
    expect(describeError(err)).toMatch(/Couldn't reach/);
  });

  it('times out slow requests', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => new Promise((_res, rej) => {
      (init as RequestInit).signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')));
    }));
    await expect(request('/slow', { timeoutMs: 20 })).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('fails fast when the browser is offline', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(request('/x')).rejects.toMatchObject({ kind: 'offline' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
