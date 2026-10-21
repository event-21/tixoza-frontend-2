// JWT pair from POST accounts/token/. Browser-only; on the server every getter returns null.
// "Remember me" keeps the pair in localStorage, otherwise sessionStorage (cleared with the tab).

export interface AuthTokens {
  access: string;
  refresh: string;
}

const KEY = "tixoza-auth";
const listeners = new Set<() => void>();
let cached: AuthTokens | null | undefined;

const stores = () => (typeof window === "undefined" ? [] : [window.localStorage, window.sessionStorage]);

export function getTokens(): AuthTokens | null {
  if (typeof window === "undefined") return null;
  if (cached === undefined) {
    cached = null;
    try {
      for (const store of stores()) {
        const raw = store.getItem(KEY);
        if (raw) {
          cached = JSON.parse(raw) as AuthTokens;
          break;
        }
      }
    } catch {
      // Storage blocked or corrupt: treat as signed out.
    }
  }
  return cached;
}

/** `remember` only matters for a fresh login; refreshes keep the store the pair already lives in. */
export function setTokens(tokens: AuthTokens | null, remember?: boolean) {
  const current = (() => {
    try {
      return window.localStorage.getItem(KEY) ? window.localStorage : window.sessionStorage;
    } catch {
      return null;
    }
  })();
  cached = tokens;
  try {
    for (const store of stores()) store.removeItem(KEY);
    if (tokens) {
      const target = remember === undefined ? current : remember ? window.localStorage : window.sessionStorage;
      target?.setItem(KEY, JSON.stringify(tokens));
    }
  } catch {
    // Storage blocked (private mode): tokens still live in memory for this tab.
  }
  listeners.forEach((l) => l());
}

export function subscribeTokens(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
