// Test data and checks over QuickPizza's API: faster than the screen, and the only way to know
// what the server really saved.
import type { Credentials, Pizza, Rating } from '../../../src/api/types.ts';
import { buildUser } from '../../../src/data/userFactory.ts';

/** The server the app is built for, as seen from this computer (see src/config.ts of the app). */
export const SERVER_URL = 'http://localhost:3333';

async function request<T>(method: 'GET' | 'POST', path: string, data?: unknown, token?: string) {
  const response = await fetch(`${SERVER_URL}${path}`, {
    method,
    headers: token ? { Authorization: `Token ${token}` } : {},
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${method} ${path} failed: HTTP ${response.status}`);
  return (await response.json()) as T;
}

/** A user of its own for every test, so no test sees the ratings of another. */
export async function registerUser(): Promise<Credentials> {
  const user = buildUser();
  await request('POST', '/api/users', user);
  return user;
}

export interface SavedRating {
  pizzaName: string;
  stars: number;
}

/** What the server saved for this user. */
export async function savedRatings(user: Credentials): Promise<SavedRating[]> {
  const { token } = await request<{ token: string }>('POST', '/api/users/token/login', user);
  const { ratings } = await request<{ ratings: Rating[] }>('GET', '/api/ratings', undefined, token);
  return Promise.all(
    ratings.map(async ({ pizza_id, stars }) => {
      const pizza = await request<Pizza>('GET', `/api/pizza/${pizza_id}`, undefined, token);
      return { pizzaName: pizza.name, stars };
    }),
  );
}
