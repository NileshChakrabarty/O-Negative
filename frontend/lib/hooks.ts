'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api';
import { KEYS, readJSON, writeJSON } from './storage';
import type { BanksResponse, DonorsResponse } from './types';

export interface Resource<T> {
  data: T | null;
  loading: boolean;
  error: unknown;
  reload: () => void;
}

/** Generic fetch-on-change hook with abort on dependency change. */
function useResource<T>(key: string | null, fetcher: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(key !== null);
  const [error, setError] = useState<unknown>(null);
  const [nonce, setNonce] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    if (key === null) { setLoading(false); return; }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetcherRef.current(controller.signal)
      .then(d => { if (!controller.signal.aborted) setData(d); })
      .catch(e => {
        if (controller.signal.aborted || (e instanceof ApiError && e.kind === 'aborted')) return;
        setError(e);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [key, nonce]);

  const reload = useCallback(() => setNonce(n => n + 1), []);
  return { data, loading, error, reload };
}

const sameCity = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface CachedBanks { savedAt: string; data: BanksResponse }

/**
 * Blood banks for a city. Successful results are saved on the device so the
 * phone numbers remain available offline or when the server is down.
 */
export function useBanks(city: string | null): Resource<BanksResponse> & { savedAt: string | null } {
  const res = useResource<BanksResponse>(city ? `banks:${city}` : null, signal => api.banks(city as string, signal));
  const [cached, setCached] = useState<CachedBanks | null>(null);

  useEffect(() => {
    if (city && res.data && sameCity(res.data.location, city)) {
      writeJSON(KEYS.banks(city), { savedAt: new Date().toISOString(), data: res.data } satisfies CachedBanks);
    }
  }, [city, res.data]);

  useEffect(() => {
    setCached(city && res.error ? readJSON<CachedBanks>(KEYS.banks(city)) : null);
  }, [city, res.error]);

  if (res.error && cached) {
    return { ...res, data: cached.data, savedAt: cached.savedAt };
  }
  // Don't show the previous city's banks while the new city loads.
  const data = res.data && city && sameCity(res.data.location, city) ? res.data : null;
  return { ...res, data, savedAt: null };
}

export function useDonors(city: string | null, bloodGroup: string | null): Resource<DonorsResponse> {
  const group = bloodGroup && bloodGroup !== 'ALL' ? bloodGroup : null;
  return useResource<DonorsResponse>(
    city ? `donors:${city}:${group ?? 'all'}` : null,
    signal => api.donors(city as string, group, signal),
  );
}

/** Remembers which donors were alerted from this device, so a second alert needs an explicit choice. */
export function useAlerted() {
  const [alerted, setAlerted] = useState<Record<string, string>>({});
  useEffect(() => { setAlerted(readJSON<Record<string, string>>(KEYS.alerted) ?? {}); }, []);
  const markAlerted = useCallback((ids: string[]) => {
    setAlerted(prev => {
      const now = new Date().toISOString();
      const next = { ...prev };
      ids.forEach(id => { next[id] = now; });
      writeJSON(KEYS.alerted, next);
      return next;
    });
  }, []);
  return { alerted, markAlerted };
}

/** Seconds elapsed while `active` is true. */
export function useElapsed(active: boolean): number {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!active) return;
    setS(0);
    const start = Date.now();
    const iv = window.setInterval(() => setS(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(iv);
  }, [active]);
  return s;
}
