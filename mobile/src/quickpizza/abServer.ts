// The A/B server as the tests use it: read what it saved, or break it for one user.
import { browser } from '@wdio/globals';

import type { Credentials } from '../../../src/api/types.ts';
import type { ExperimentEvent } from '../../../tools/ab-server/experiment.ts';
import { AB_PORT, type Fault } from '../../../tools/ab-server/server.ts';

const userUrl = ({ username }: Credentials, resource: string): string =>
  `http://127.0.0.1:${AB_PORT}/users/${username}/${resource}`;

async function call(url: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${init.method ?? 'GET'} ${url}: HTTP ${response.status}`);
  return response.json();
}

/** Breaks the A/B server for this user only. */
export async function breakAbServer(user: Credentials, fault: Fault): Promise<void> {
  await call(userUrl(user, 'fault'), { method: 'PUT', body: JSON.stringify({ fault }) });
}

/** What the server saved for this user, in the order it arrived. */
export async function savedEvents(user: Credentials): Promise<ExperimentEvent[]> {
  return (await call(userUrl(user, 'events'))) as ExperimentEvent[];
}

/** The same, once the rating is in: the app does not wait for its events, so they come later. */
export async function savedEventsAfterRating(user: Credentials): Promise<ExperimentEvent[]> {
  await browser.waitUntil(
    async () => (await savedEvents(user)).some(({ name }) => name === 'pizza_rated'),
    { timeoutMsg: 'The A/B server got no pizza_rated event' },
  );
  return savedEvents(user);
}
