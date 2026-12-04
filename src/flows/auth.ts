import { expect, type BrowserContext } from '@playwright/test';
import type { QuickPizzaClient } from '../api/QuickPizzaClient';
import type { Credentials } from '../api/types';
import { env } from '../config/env';

/**
 * Business-level flows that combine the API client and the browser.
 * Page objects describe one screen; flows describe a goal ("be signed in as X").
 */

/**
 * Signs a user in without touching the login form: logs in over the API and puts the
 * session cookie into the browser. Roughly 10x faster than the UI, and the UI login
 * itself is still covered by its own test.
 */
export async function signInViaApi(
  context: BrowserContext,
  api: QuickPizzaClient,
  user: Credentials,
): Promise<QuickPizzaClient> {
  const session = await api.login(user);
  expect(session.status, `API login for ${user.username} failed`).toBe(200);

  await context.addCookies([
    { name: 'qp_user_token', value: session.body.token, url: env.baseUrl, sameSite: 'Strict' },
  ]);

  const signedIn = api.withToken(session.body.token);
  await expectSignedInAs(signedIn, user.username);
  return signedIn;
}

/**
 * Identity check: the server must agree on who the token belongs to.
 * QuickPizza silently maps unknown tokens to a default user, so "got 200" alone proves nothing.
 */
export async function expectSignedInAs(api: QuickPizzaClient, username: string): Promise<void> {
  const me = await api.whoAmI();
  expect(me.status).toBe(200);
  expect(me.body.username, 'session belongs to a different user').toBe(username);
}
