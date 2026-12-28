import { API_URL, REQUEST_TIMEOUT_MS } from '../config';

export interface Credentials {
  username: string;
  password: string;
}

export interface Recommendation {
  pizza: {
    id: number;
    name: string;
    dough: { name: string };
    ingredients: { ID: number; name: string }[];
  };
  /** Per slice. */
  calories: number;
  vegetarian: boolean;
}

/** Why a request failed, so a screen can choose its message without knowing HTTP. */
export type ApiFailure = 'unauthorized' | 'unreachable' | 'unexpected';

export class ApiError extends Error {
  constructor(readonly reason: ApiFailure) {
    super(`QuickPizza request failed: ${reason}`);
    this.name = 'ApiError';
  }
}

/** Returns the user's token. */
export async function login(credentials: Credentials): Promise<string> {
  const body = await post<{ token?: string }>('/api/users/token/login', { data: credentials });
  if (!body.token) throw new ApiError('unexpected');
  return body.token;
}

/** The name of the user this token belongs to. */
export async function whoAmI(token: string): Promise<string> {
  const body = await post<{ username: string }>('/api/users/token/authenticate', { token });
  return body.username;
}

/** What the pizza must be like. Empty means any pizza. */
export interface PizzaWishes {
  mustBeVegetarian?: boolean;
  maxCaloriesPerSlice?: number;
}

export function recommendPizza(token: string, wishes: PizzaWishes): Promise<Recommendation> {
  return post('/api/pizza', { token, data: wishes });
}

export async function ratePizza(token: string, pizzaId: number, stars: number): Promise<void> {
  await post('/api/ratings', { token, data: { pizza_id: pizzaId, stars } });
}

async function post<T>(path: string, options: { token?: string; data?: unknown }): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = `Token ${options.token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers,
      body: options.data === undefined ? undefined : JSON.stringify(options.data),
      signal: controller.signal,
    }).catch(() => {
      throw new ApiError('unreachable');
    });
    if (response.status === 401) throw new ApiError('unauthorized');
    if (!response.ok) throw new ApiError('unexpected');
    return await (response.json() as Promise<T>).catch(() => {
      throw new ApiError(controller.signal.aborted ? 'unreachable' : 'unexpected');
    });
  } finally {
    clearTimeout(timer);
  }
}
