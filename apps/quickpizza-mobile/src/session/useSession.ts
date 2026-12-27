import { useCallback, useEffect, useState } from 'react';
import { ApiError, login, whoAmI, type Credentials } from '../api/quickpizza';
import { sessionStore, type Session } from './sessionStore';

/**
 * QuickPizza accepts a token it does not know (for example after a server restart) and silently
 * treats it as its default user, so ratings would go to someone else. Asking who the token
 * belongs to is the only way to notice. Without an answer the session stays: offline is not
 * signed out.
 */
async function stillValid(session: Session): Promise<boolean> {
  try {
    return (await whoAmI(session.token)) === session.username;
  } catch (cause) {
    return !(cause instanceof ApiError && cause.reason === 'unauthorized');
  }
}

/** The signed-in user. `loading` is true until the saved session was read and checked. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);

  const end = useCallback(async (reason: 'signed-out' | 'expired') => {
    await sessionStore.clear();
    setExpired(reason === 'expired');
    setSession(null);
  }, []);

  useEffect(() => {
    void (async () => {
      const saved = await sessionStore.load();
      if (saved && !(await stillValid(saved))) await end('expired');
      else setSession(saved);
      setLoading(false);
    })();
  }, [end]);

  const signIn = useCallback(async (credentials: Credentials) => {
    const next = { username: credentials.username, token: await login(credentials) };
    await sessionStore.save(next);
    setExpired(false);
    setSession(next);
  }, []);

  const signOut = useCallback(() => end('signed-out'), [end]);
  const expire = useCallback(() => end('expired'), [end]);

  return { session, loading, expired, signIn, signOut, expire };
}
