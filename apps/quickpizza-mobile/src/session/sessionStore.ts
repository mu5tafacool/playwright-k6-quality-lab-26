import * as SecureStore from 'expo-secure-store';

export interface Session {
  username: string;
  token: string;
}

const KEY = 'quickpizza-session';

/**
 * Keeps the session in the iOS Keychain / Android Keystore, never in plain app storage.
 * The iOS Keychain survives deleting the app, so a reinstall alone does not sign the user out.
 */
export const sessionStore = {
  async load(): Promise<Session | null> {
    try {
      const saved = await SecureStore.getItemAsync(KEY);
      return saved ? (JSON.parse(saved) as Session) : null;
    } catch {
      // Unreadable (for example restored from a backup): the user signs in again.
      return null;
    }
  },
  save: (session: Session): Promise<void> => SecureStore.setItemAsync(KEY, JSON.stringify(session)),
  clear: (): Promise<void> => SecureStore.deleteItemAsync(KEY),
};
