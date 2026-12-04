import type { APIRequestContext, APIResponse } from '@playwright/test';
import { log } from '../utils/logger';
import type {
  Credentials,
  Dough,
  Ingredient,
  IngredientType,
  PizzaRecommendation,
  PizzaRestrictions,
  Rating,
  User,
} from './types';

/** Status + parsed body, so positive and negative tests share one client. */
export interface ApiResult<T> {
  status: number;
  body: T;
}

type ErrorBody = { error?: string };

/**
 * Thin, typed wrapper over the QuickPizza HTTP API.
 * One method per endpoint; no assertions inside, tests decide what "correct" means.
 */
export class QuickPizzaClient {
  private token?: string;

  /** The token this client sends, if any (used to seed a browser session). */
  get sessionToken(): string | undefined {
    return this.token;
  }

  constructor(private readonly request: APIRequestContext) {}

  /** Returns a copy of this client that sends the given user token. */
  withToken(token: string): QuickPizzaClient {
    const client = new QuickPizzaClient(this.request);
    client.token = token;
    return client;
  }

  // --- users -------------------------------------------------------------

  register(user: Credentials): Promise<ApiResult<User & ErrorBody>> {
    return this.send('POST', '/api/users', user);
  }

  login(user: Credentials): Promise<ApiResult<{ token: string } & ErrorBody>> {
    return this.send('POST', '/api/users/token/login', user);
  }

  /** Who the current token belongs to. */
  whoAmI(): Promise<ApiResult<User & ErrorBody>> {
    return this.send('POST', '/api/users/token/authenticate');
  }

  /** Registers a fresh user and returns a client authenticated as that user. */
  async signUpAndLogin(user: Credentials): Promise<QuickPizzaClient> {
    const registered = await this.register(user);
    if (registered.status !== 201) {
      throw new Error(`register failed: ${registered.status} ${registered.body.error ?? ''}`);
    }
    const session = await this.login(user);
    if (session.status !== 200) {
      throw new Error(`login failed: ${session.status} ${session.body.error ?? ''}`);
    }
    return this.withToken(session.body.token);
  }

  // --- pizza -------------------------------------------------------------

  recommendPizza(
    restrictions: PizzaRestrictions = {},
  ): Promise<ApiResult<PizzaRecommendation & ErrorBody>> {
    return this.send('POST', '/api/pizza', restrictions);
  }

  listTools(): Promise<ApiResult<{ tools: string[] } & ErrorBody>> {
    return this.send('GET', '/api/tools');
  }

  listDoughs(): Promise<ApiResult<{ doughs: Dough[] } & ErrorBody>> {
    return this.send('GET', '/api/doughs');
  }

  /** `type` is typed loosely on purpose, so negative tests can send unknown values. */
  listIngredients(
    type: IngredientType | (string & {}),
  ): Promise<ApiResult<{ ingredients: Ingredient[] } & ErrorBody>> {
    return this.send('GET', `/api/ingredients/${encodeURIComponent(type)}`);
  }

  // --- ratings -----------------------------------------------------------

  rate(pizzaId: number, stars: number): Promise<ApiResult<Rating & ErrorBody>> {
    return this.send('POST', '/api/ratings', { pizza_id: pizzaId, stars });
  }

  listRatings(): Promise<ApiResult<{ ratings: Rating[] } & ErrorBody>> {
    return this.send('GET', '/api/ratings');
  }

  getRating(id: number): Promise<ApiResult<Rating & ErrorBody>> {
    return this.send('GET', `/api/ratings/${id}`);
  }

  updateRating(id: number, stars: number): Promise<ApiResult<Rating & ErrorBody>> {
    return this.send('PUT', `/api/ratings/${id}`, { stars });
  }

  deleteRating(id: number): Promise<ApiResult<ErrorBody>> {
    return this.send('DELETE', `/api/ratings/${id}`);
  }

  // --- plumbing ----------------------------------------------------------

  private async send<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    data?: unknown,
  ): Promise<ApiResult<T>> {
    const headers: Record<string, string> = {};
    if (this.token) headers.Authorization = `Token ${this.token}`;

    log.debug(`${method} ${path}`, { headers, data });
    const response = await this.request.fetch(path, { method, headers, data });
    const body = await parseBody<T>(response);
    log.debug(`${method} ${path} -> ${response.status()}`, body);

    return { status: response.status(), body };
  }
}

async function parseBody<T>(response: APIResponse): Promise<T> {
  const text = await response.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return { error: text } as T;
  }
}
