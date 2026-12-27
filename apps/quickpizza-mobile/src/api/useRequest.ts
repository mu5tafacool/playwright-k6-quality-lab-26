import { useCallback, useRef, useState } from 'react';
import { ApiError, type ApiFailure } from './quickpizza';

const MESSAGES: Record<ApiFailure, string> = {
  unauthorized: 'Wrong username or password.',
  unreachable: 'QuickPizza cannot be reached. Check that the server is running.',
  unexpected: 'Something went wrong. Please try again.',
};

/** Runs one request at a time for a screen and turns a failure into a message for the user. */
export function useRequest() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // State changes only on the next render; the ref also stops a second tap before that.
  const running = useRef(false);

  const run = useCallback(async (request: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setError(null);
    setBusy(true);
    try {
      await request();
    } catch (cause) {
      setError(MESSAGES[cause instanceof ApiError ? cause.reason : 'unexpected']);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, error, setError, run };
}
