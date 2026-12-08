import { expect, test as setup } from '@/fixtures/baseTest';
import { authFile, env } from '@/config/env';
import { buildUser } from '@/data/userFactory';

/**
 * Logs in once per role through the real UI and saves the browser state.
 * Signed-in UI tests then start with `test.use({ role: 'user' })`.
 */
setup('save session for a regular user', async ({ page, anonymousApi, loginPage }) => {
  const user = buildUser();
  const created = await anonymousApi.register(user);
  expect(created.status, 'setup user not created').toBe(201);

  await loginPage.goto();
  await loginPage.loginAs(user);
  await page.context().storageState({ path: authFile.user });
});

setup('save session for the admin', async ({ page, adminPage }) => {
  await adminPage.goto();
  await adminPage.loginAs(env.admin.user, env.admin.password);
  // Save the session only once the admin is really signed in.
  await expect(adminPage.logout).toBeVisible();
  await page.context().storageState({ path: authFile.admin });
});
