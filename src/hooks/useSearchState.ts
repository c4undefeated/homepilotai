/**
 * useSearchState
 *
 * Persists the HomeFinder search query + results in sessionStorage so the
 * user gets their results back when they navigate to a property and hit
 * "Back to results" — without re-hitting the Google / AI search APIs.
 *
 * State is tied to the browser tab session (sessionStorage) and expires
 * after STATE_TTL_MS so stale results don't linger indefinitely.
 */

const STORAGE_KEY = "livify_search_state";
const STATE_TTL_MS = 60 * 60 * 1000; // 1 hour

export interface SearchState {
  query: string;
  results: any[];
  ts: number;
  scrollY: number;
}

function readRaw(): SearchState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: SearchState = JSON.parse(raw);
    if (Date.now() - parsed.ts > STATE_TTL_MS) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeRaw(state: SearchState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // sessionStorage quota exceeded — silently skip
  }
}

export const useSearchState = () => {
  /**
   * Persist the current query + results after a successful search.
   */
  const save = (query: string, results: any[], scrollY = 0) => {
    writeRaw({ query, results, ts: Date.now(), scrollY });
  };

  /**
   * Load the most-recently saved state (if still fresh).
   * Returns null if nothing is saved or if the saved state has expired.
   */
  const load = (): SearchState | null => readRaw();

  /**
   * Update just the scroll position without touching the results.
   * Call this just before navigating away from HomeFinder so the exact
   * position can be restored when the user comes back.
   */
  const saveScroll = (scrollY: number) => {
    const current = readRaw();
    if (!current) return;
    writeRaw({ ...current, scrollY });
  };

  /**
   * Discard the saved state (e.g. when the user explicitly runs a new search
   * from a different entry point and we don't want to restore old results).
   */
  const clear = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  return { save, load, saveScroll, clear };
};
