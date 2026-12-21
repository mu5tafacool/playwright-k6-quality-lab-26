// Demo accounts that the app itself lists on its login screen. They exist only inside the demo
// app, so they are safe to keep in the repo (no real service, no real person).
import { byPlatform } from '../platform.ts';

export interface Credentials {
  username: string;
  password: string;
}

export const users = {
  standard: {
    username: byPlatform({ android: 'bod@example.com', ios: 'bob@example.com' }),
    password: '10203040',
  },
  lockedOut: { username: 'alice@example.com', password: '10203040' },
} satisfies Record<string, Credentials>;

/** What the login screen says when a field is left empty. */
export const missingLoginField = {
  username: 'Username is required',
  password: byPlatform({ android: 'Enter Password', ios: 'Password is required' }),
};
