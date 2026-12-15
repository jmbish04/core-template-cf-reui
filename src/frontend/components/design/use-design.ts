import { useCallback, useEffect, useState } from "react";

import { ApiError, apiGet } from "@/lib/api";

export interface Loaded<T> {
  data: T | null;
  error: string | null;
  /** No session on this app yet. The page asks for the key instead of showing an error. */
  signedOut: boolean;
  retry: () => void;
}

/** GET `/api/design{path}`. `null` skips the call. */
export function useDesign<T>(path: string | null): Loaded<T> {
  const [state, setState] = useState<Omit<Loaded<T>, "retry">>({
    data: null,
    error: null,
    signedOut: false,
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (path === null) return;
    let stale = false;
    setState({ data: null, error: null, signedOut: false });
    apiGet<T>(`design${path}`)
      .then((data) => !stale && setState({ data, error: null, signedOut: false }))
      .catch((e) => {
        if (stale) return;
        const signedOut = e instanceof ApiError && e.status === 401;
        setState({
          data: null,
          signedOut,
          error: e instanceof Error ? e.message : "The design data did not load.",
        });
      });
    return () => {
      stale = true;
    };
  }, [path, nonce]);

  return { ...state, retry: useCallback(() => setNonce((n) => n + 1), []) };
}
