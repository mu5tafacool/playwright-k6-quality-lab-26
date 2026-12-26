import { API_URL, REQUEST_TIMEOUT_MS } from '../config';

export interface Credentials {
  username: string;
  password: string;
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
  const body = await post<{ token?: string }>('/api/users/token/login', credentials);
  if (!body.token) throw new ApiError('unexpected');
  return body.token;
}

async function post<T>(path: string, data: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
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
