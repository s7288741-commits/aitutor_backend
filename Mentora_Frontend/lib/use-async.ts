"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Settled<T> = { for: string | null; data: T | null; error: Error | null };

/** Runs an async loader with loading / error / retry state. `key` null = don't run yet. */
export function useAsync<T>(loader: () => Promise<T>, key: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Settled<T>>({ for: null, data: null, error: null });
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const reqKey = key === null ? null : `${key}#${attempt}`;

  useEffect(() => {
    if (reqKey === null) return;
    let live = true;
    loaderRef.current().then(
      (data) => live && setState({ for: reqKey, data, error: null }),
      (error: Error) => live && setState({ for: reqKey, data: null, error })
    );
    return () => {
      live = false;
    };
  }, [reqKey]);

  const settled = reqKey !== null && state.for === reqKey;
  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return {
    data: settled ? state.data : null,
    error: settled ? state.error : null,
    loading: reqKey !== null && !settled,
    retry,
  };
}
