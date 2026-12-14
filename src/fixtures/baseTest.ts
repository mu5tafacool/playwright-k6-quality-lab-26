import { test as base } from '@playwright/test';
import { QuickPizzaClient } from '../api/QuickPizzaClient';
import type { Credentials } from '../api/types';
import { authFile, env, type Role } from '../config/env';
import { buildUser } from '../data/userFactory';
import { signInViaApi } from '../flows/auth';
import { AdminPage } from '../pages/AdminPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';

export { expect } from './matchers';
export { knownIssue, tag } from '../config/tags';

interface Options {
  /** Which saved session the browser starts with. Set per file: test.use({ role: 'user' }). */
  role: Role;
  /** Abort requests to other hosts (analytics, maps, fonts): faster, deterministic, no billing. */
  blockThirdParty: boolean;
}

interface Fixtures {
  homePage: HomePage;
  loginPage: LoginPage;
  adminPage: AdminPage;
  /** Client with no credentials, for public endpoints and negative tests. */
  anonymousApi: QuickPizzaClient;
  /** A brand-new user, registered through the API. Isolated per test. */
  newUser: Credentials;
  /** Client authenticated as `newUser`. */
  userApi: QuickPizzaClient;
  /** Browser already signed in as `newUser` (via API cookie), plus that user's API client. */
  signedInUser: { user: Credentials; api: QuickPizzaClient };
}

export const test = base.extend<Fixtures & Options>({
  role: ['guest', { option: true }],
  blockThirdParty: [true, { option: true }],

  // Network rules live on the browser context itself, so they apply to every page a test opens
  // and cost nothing when a test never asks for a browser (API tests use only `request`).
  context: async ({ context, blockThirdParty }, use) => {
    if (blockThirdParty) {
      const appHost = new URL(env.baseUrl).host;
      await context.route(
        (url) => url.host !== appHost,
        (route) => route.abort('blockedbyclient'),
      );
    }
    await use(context);
  },

  storageState: async ({ role }, use) => {
    await use(role === 'guest' ? undefined : authFile[role]);
  },

  homePage: async ({ page }, use) => use(new HomePage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  adminPage: async ({ page }, use) => use(new AdminPage(page)),

  anonymousApi: async ({ request }, use) => use(new QuickPizzaClient(request)),

  newUser: async ({ anonymousApi }, use) => {
    const user = buildUser();
    const created = await anonymousApi.register(user);
    if (created.status !== 201) throw new Error(`could not create test user: ${created.status}`);
    await use(user);
  },

  userApi: async ({ anonymousApi, newUser }, use) => {
    const session = await anonymousApi.login(newUser);
    if (session.status !== 200) throw new Error(`could not log in test user: ${session.status}`);
    await use(anonymousApi.withToken(session.body.token));
  },

  signedInUser: async ({ context, anonymousApi, newUser }, use) => {
    const api = await signInViaApi(context, anonymousApi, newUser);
    await use({ user: newUser, api });
  },
});
