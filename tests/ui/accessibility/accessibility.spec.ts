import { env } from '@/config/env';
import { expect, knownIssue, tag, test } from '@/fixtures/baseTest';

/**
 * axe scans of every screen against WCAG 2.2 A and AA.
 *
 * Rules that QuickPizza breaks today are left out only on the screens where they break, and each
 * one has a known-issue test below. When such a test reports that its bug is fixed, remove the
 * rule here too: the screen tests then guard it.
 */
const CONTRAST = 'color-contrast'; // #73
const TITLE = 'document-title'; // #72
const LIST_NAME = 'select-name'; // #71

test.describe('Accessibility (WCAG A and AA)', { tag: [tag.accessibility] }, () => {
  test('the home page has no new violations', async ({ page, homePage }) => {
    await homePage.goto();

    await expect(page).toHaveNoA11yViolations({ except: [CONTRAST] });
  });

  test(
    'the pizza recommendation has no new violations',
    { tag: [tag.recommendation] },
    async ({ page, homePage }) => {
      await homePage.goto();
      await homePage.requestPizza();

      await expect(page).toHaveNoA11yViolations({ except: [CONTRAST] });
    },
  );

  test(
    'the advanced options have no new violations',
    { tag: [tag.recommendation] },
    async ({ page, homePage }) => {
      await homePage.goto();
      await homePage.customize({ vegetarian: true });

      await expect(page).toHaveNoA11yViolations({ except: [CONTRAST, LIST_NAME] });
    },
  );

  test(
    'the login page has no new violations',
    { tag: [tag.auth, tag.login] },
    async ({ page, loginPage }) => {
      await loginPage.goto();

      await expect(page).toHaveNoA11yViolations({ except: [CONTRAST, TITLE] });
    },
  );

  test(
    'the profile page with a rating has no new violations',
    { tag: [tag.ratings] },
    async ({ page, loginPage, signedInUser }) => {
      const pizza = await signedInUser.api.recommendPizza();
      const rating = await signedInUser.api.rate(pizza.body.pizza.id, 5);
      expect(rating.status).toBe(201);
      await loginPage.goto();
      await loginPage.ratings();

      await expect(page).toHaveNoA11yViolations({ except: [CONTRAST, TITLE] });
    },
  );

  test(
    'the admin page has no new violations',
    { tag: [tag.admin] },
    async ({ page, adminPage }) => {
      await adminPage.goto();
      await adminPage.loginAs(env.admin.user, env.admin.password);

      await expect(page).toHaveNoA11yViolations({ except: [CONTRAST, TITLE] });
    },
  );

  test.fail(
    'the "Excluded tools" list has an accessible name',
    knownIssue(71, 'the list has no accessible name', tag.recommendation),
    async ({ page, homePage }) => {
      await homePage.goto();
      await homePage.customize({ vegetarian: true });

      await expect(page).toHaveNoA11yViolations({ only: [LIST_NAME] });
    },
  );

  test.fail(
    'the login page has a title',
    knownIssue(72, 'login, profile and admin have no <title>', tag.auth, tag.login),
    async ({ page, loginPage }) => {
      await loginPage.goto();

      await expect(page).toHaveNoA11yViolations({ only: [TITLE] });
    },
  );

  test.fail(
    'links and rating buttons have enough color contrast',
    knownIssue(73, 'contrast is 2.5 to 3.5; expected 4.5', tag.recommendation),
    async ({ page, homePage }) => {
      await homePage.goto();
      await homePage.requestPizza();

      await expect(page).toHaveNoA11yViolations({ only: [CONTRAST] });
    },
  );
});
