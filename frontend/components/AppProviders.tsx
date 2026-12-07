'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { FALLBACK_LOCATIONS } from '@/lib/format';
import { KEYS, readJSON, writeJSON } from '@/lib/storage';
import type { SystemStatus } from '@/lib/types';

export interface Prefs {
  city: string;
  /** null = "not sure" / not chosen yet */
  bloodGroup: string | null;
}

export type ServerState = 'checking' | 'up' | 'down';

interface ToastMsg { id: number; text: string; tone: 'safe' | 'error' | 'wait' }

interface AppContextValue {
  status: SystemStatus | null;
  server: ServerState;
  online: boolean;
  refreshStatus: () => void;
  locations: string[];
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  toast: (text: string, tone?: ToastMsg['tone']) => void;
  /** True unless the server says alerts really go out. Default to simulated when unknown. */
  simulated: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEFAULT_PREFS: Prefs = { city: 'Sonipat', bloodGroup: null };
const STATUS_POLL_MS = 30000;

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [server, setServer] = useState<ServerState>('checking');
  const [online, setOnline] = useState(true);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastId = useRef(0);

  // Restore preferences after mount (avoids SSR hydration mismatch).
  useEffect(() => {
    const saved = readJSON<Prefs>(KEYS.prefs);
    if (saved && typeof saved.city === 'string') setPrefsState({ ...DEFAULT_PREFS, ...saved });
  }, []);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState(prev => {
      const next = { ...prev, ...p };
      writeJSON(KEYS.prefs, next);
      return next;
    });
  }, []);

  const refreshStatus = useCallback(() => {
    api.status()
      .then(s => { setStatus(s); setServer('up'); })
      .catch(() => setServer('down'));
  }, []);

  useEffect(() => {
    refreshStatus();
    const tick = () => { if (document.visibilityState === 'visible') refreshStatus(); };
    const iv = window.setInterval(tick, STATUS_POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { window.clearInterval(iv); document.removeEventListener('visibilitychange', tick); };
  }, [refreshStatus]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    window.addEventListener('online', refreshStatus);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      window.removeEventListener('online', refreshStatus);
    };
  }, [refreshStatus]);

  const toast = useCallback((text: string, tone: ToastMsg['tone'] = 'safe') => {
    const id = ++toastId.current;
    setToasts(t => [...t, { id, text, tone }]);
    window.setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), tone === 'error' ? 8000 : 4500);
  }, []);

  const locations = status?.supported_locations?.length ? status.supported_locations : FALLBACK_LOCATIONS;

  const value = useMemo<AppContextValue>(() => ({
    status, server, online, refreshStatus, locations, prefs, setPrefs, toast,
    simulated: !status || status.notification_mode !== 'real' || status.notification_delivery !== 'delivered',
  }), [status, server, online, refreshStatus, locations, prefs, setPrefs, toast]);

  return (
    <AppContext.Provider value={value}>
      {children}
      <div aria-live="polite" aria-atomic="false" className="fixed inset-x-0 bottom-[84px] lg:bottom-6 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none">
        {toasts.map(t => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className={`animate-enter pointer-events-auto max-w-md w-full rounded-card border px-4 py-3 text-sm font-bold shadow-raised bg-surface ${
              t.tone === 'error' ? 'border-blood text-blood' : t.tone === 'wait' ? 'border-wait text-wait' : 'border-safe text-safe'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProviders>');
  return ctx;
}
