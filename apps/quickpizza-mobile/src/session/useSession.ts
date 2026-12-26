import { useCallback, useEffect, useState } from 'react';
import { login, type Credentials } from '../api/quickpizza';
import { sessionStore, type Session } from './sessionStore';

/** The signed-in user. `loading` is true until the saved session was read. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void sessionStore.load().then((saved) => {
      setSession(saved);
      setLoading(false);
    });
  }, []);

  const signIn = useCallback(async (credentials: Credentials) => {
    const next = { username: credentials.username, token: await login(credentials) };
    await sessionStore.save(next);
    setSession(next);
  }, []);

  const signOut = useCallback(async () => {
    await sessionStore.clear();
    setSession(null);
  }, []);

  return { session, loading, signIn, signOut };
}
