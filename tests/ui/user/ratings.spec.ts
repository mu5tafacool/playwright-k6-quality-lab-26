import { expect, tag, test } from '@/fixtures/baseTest';

test.describe('Ratings (signed-in user)', { tag: [tag.ratings] }, () => {
  test('a rating made over the API shows up on the profile page', async ({
    signedInUser,
    loginPage,
  }) => {
    const pizza = await signedInUser.api.recommendPizza();
    expect(pizza.status).toBe(200);
    const rating = await signedInUser.api.rate(pizza.body.pizza.id, 5);
    expect(rating.status).toBe(201);

    await loginPage.goto();

    expect(await loginPage.ratings()).toContain(
      `Rating ID: ${rating.body.id} (stars=5, pizza_id=${pizza.body.pizza.id})`,
    );
  });

  test(
    '"Love it!" on the home page saves the rating',
    { tag: [tag.smoke] },
    async ({ signedInUser, homePage }) => {
      await homePage.goto();
      const { card } = await homePage.requestPizza();

      await card.loveIt.click();

      await expect(card.rateResult).toHaveText('Rated!');
      const saved = await signedInUser.api.listRatings();
      expect(saved.body.ratings.map((r) => r.stars)).toContain(5);
    },
  );
});
