import { expect, tag, test } from '@/fixtures/baseTest';

test.describe('Home page (guest)', () => {
  test(
    'shows the landing page with a login link and no profile link',
    { tag: [tag.smoke, tag.auth] },
    async ({ homePage }) => {
      await homePage.goto();

      await expect(homePage.headline).toBeVisible();
      await expect(homePage.loginLink).toHaveAttribute('href', '/login');
      await expect(homePage.profileLink).toBeHidden();
    },
  );

  test(
    'a guest gets a complete pizza recommendation',
    { tag: [tag.smoke, tag.recommendation] },
    async ({ homePage }) => {
      await homePage.goto();

      const { card } = await homePage.requestPizza();

      await test.step('every field of the card is filled', async () => {
        await card.expectFilled('Name');
        await card.expectFilled('Dough');
        await card.expectFilled('Tool');
        await expect(card.field('Calories per slice')).toHaveText(/Calories per slice:\s*[1-9]\d*/);
      });
    },
  );

  test(
    'advanced options shape the recommendation',
    { tag: [tag.recommendation] },
    async ({ homePage }) => {
      await homePage.goto();
      await homePage.customize({
        vegetarian: true,
        excludedTools: ['Knife'],
        customName: 'Green Machine',
      });

      const { card, pizza } = await homePage.requestPizza();

      expect(pizza).toBeVegetarian();
      expect(pizza.pizza.tool).not.toBe('Knife');
      await expect(card.field('Name')).toContainText('Green Machine');
    },
  );
});
