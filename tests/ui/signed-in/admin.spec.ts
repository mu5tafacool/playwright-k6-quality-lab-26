import { expect, tag, test } from '@/fixtures/baseTest';

// Starts with the admin session saved by the setup project.
test.use({ role: 'admin' });

test(
  'the admin sees the latest recommendations',
  { tag: [tag.smoke, tag.admin] },
  async ({ adminPage, anonymousApi, newUser }) => {
    const api = await anonymousApi.signUpAndLogin({ ...newUser, username: `${newUser.username}x` });
    const { body } = await api.recommendPizza({ customName: 'Admin Check Pizza' });

    await adminPage.goto();

    await expect(adminPage.latestHeading).toBeVisible();
    // Filter by name, not .first(): parallel tests also create pizzas.
    await expect(adminPage.recommendations.filter({ hasText: body.pizza.name })).not.toHaveCount(0);
  },
);
