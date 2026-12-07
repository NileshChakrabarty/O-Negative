/**
 * Typed API client. Every call has a timeout and failures are normalised into
 * an ApiError whose `kind` drives the copy shown to the user.
 */
import type {
  AuditResponse, BanksResponse, DonorStatus, DonorsResponse, NotifyRequest,
  NotifyResponse, QueryRequest, QueryResponse, SystemStatus,
} from './types';

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '');

export type ApiErrorKind = 'offline' | 'timeout' | 'network' | 'http' | 'aborted';

export class ApiError extends Error {
  constructor(public kind: ApiErrorKind, message: string, public status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, timeoutMs = 15000, signal } = opts;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('offline', 'You appear to be offline.');
  }
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = `The server returned an error (${res.status}).`;
      try {
        const data = await res.json();
        if (typeof data?.detail === 'string') detail = data.detail;
      } catch { /* non-JSON body */ }
      throw new ApiError('http', detail, res.status);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (timedOut) throw new ApiError('timeout', 'The server took too long to respond.');
    if (signal?.aborted) throw new ApiError('aborted', 'Request cancelled.');
    throw new ApiError('network', "Couldn't reach the O-Negative server.");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

const qs = (params: Record<string, string | number | undefined | null>) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') s.set(k, String(v)); });
  return s.toString();
};

export const api = {
  status: (signal?: AbortSignal) => request<SystemStatus>('/api/system/status', { signal, timeoutMs: 8000 }),
  banks: (location: string, signal?: AbortSignal) =>
    request<BanksResponse>(`/api/banks?${qs({ location })}`, { signal, timeoutMs: 15000 }),
  donors: (location: string, bloodGroup?: string | null, signal?: AbortSignal) =>
    request<DonorsResponse>(`/api/donors?${qs({ location, blood_group: bloodGroup })}`, { signal }),
  setDonorStatus: (donorId: string, status: Extract<DonorStatus, 'available' | 'unavailable'>) =>
    request<{ donor_id: string; new_status: DonorStatus; success: boolean }>('/api/donors/toggle', {
      method: 'POST', body: { donor_id: donorId, status },
    }),
  // Model + retrieval can take a while; the backend itself gives up on Gemini after ~25 s.
  query: (body: QueryRequest, signal?: AbortSignal) =>
    request<QueryResponse>('/api/query', { method: 'POST', body, signal, timeoutMs: 75000 }),
  notify: (body: NotifyRequest) =>
    request<NotifyResponse>('/api/notify', { method: 'POST', body, timeoutMs: 20000 }),
  audit: (signal?: AbortSignal) => request<AuditResponse>('/api/notifications/audit', { signal }),
};

/** Human copy for an error, suitable for a Notice. */
export function describeError(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.kind) {
      case 'offline': return "You're offline. Reconnect and try again.";
      case 'timeout': return 'The server is taking too long. Try again in a moment.';
      case 'network': return "Couldn't reach the O-Negative server. It may be down or restarting.";
      case 'http': return err.message;
      case 'aborted': return 'Cancelled.';
    }
  }
  return 'Something went wrong. Try again.';
}
