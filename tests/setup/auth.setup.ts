import { test as setup } from '../../src/fixtures/baseTest';
import { authFile, env } from '../../src/config/env';
import { buildUser } from '../../src/data/userFactory';

/**
 * Logs in once per role through the real UI and saves the browser state.
 * Signed-in UI tests then start with `test.use({ role: 'user' })`.
 */
setup('save session for a regular user', async ({ page, anonymousApi, loginPage }) => {
  const user = buildUser();
  const created = await anonymousApi.register(user);
  if (created.status !== 201) throw new Error(`setup user not created: ${created.status}`);

  await loginPage.goto();
  await loginPage.loginAs(user);
  await page.context().storageState({ path: authFile.user });
});

setup('save session for the admin', async ({ page, adminPage }) => {
  await adminPage.goto();
  await adminPage.loginAs(env.admin.user, env.admin.password);
  await page.context().storageState({ path: authFile.admin });
});
