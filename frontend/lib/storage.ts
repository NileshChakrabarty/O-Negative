/** localStorage wrappers that never throw (private mode, quota, SSR). */
export function readJSON<T>(key: string): T | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the feature degrades, nothing breaks */
  }
}

export const KEYS = {
  prefs: 'oneg:prefs:v1',
  banks: (city: string) => `oneg:banks:v1:${city.toLowerCase()}`,
  alerted: 'oneg:alerted:v1',
};
