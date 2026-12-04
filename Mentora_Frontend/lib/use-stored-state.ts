"use client";

import { useCallback, useState } from "react";

/**
 * useState that survives a page refresh within the same tab (sessionStorage).
 * For in-progress learning steps only: closing the tab starts clean.
 * Only use in components that mount on the client (after data has loaded).
 */
export function useStoredState<T>(key: string, initial: T | (() => T)) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw) as T;
    } catch {
      /* storage unavailable or corrupt: fall back to the initial value */
    }
    return typeof initial === "function" ? (initial as () => T)() : initial;
  });

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          sessionStorage.setItem(key, JSON.stringify(v));
        } catch {
          /* ignore quota or privacy-mode errors */
        }
        return v;
      });
    },
    [key]
  );

  const clear = useCallback(() => {
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }, [key]);

  return [value, set, clear] as const;
}
