import { AB_TIMEOUT_MS, AB_URL } from '../config';

/** A: one recommend button. B: quick choices above it. */
export type Variant = 'A' | 'B';
export type ExperimentEvent = 'variant_shown' | 'pizza_recommended' | 'pizza_rated';

/** The user's variant, or null when the A/B server gives no usable answer in time. */
export async function fetchVariant(username: string): Promise<Variant | null> {
  try {
    const { variant } = await call<{ variant?: unknown }>(
      `/users/${encodeURIComponent(username)}/variant`,
    );
    return variant === 'A' || variant === 'B' ? variant : null;
  } catch {
    return null;
  }
}

/** Nobody waits for this: a lost event must never stop or slow down the user. */
export function sendEvent(user: string, variant: Variant, name: ExperimentEvent): void {
  call('/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user, variant, name }),
  }).catch(() => {});
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AB_TIMEOUT_MS);
  try {
    const response = await fetch(`${AB_URL}${path}`, { ...init, signal: controller.signal });
    if (!response.ok) throw new Error(`A/B server answered ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
