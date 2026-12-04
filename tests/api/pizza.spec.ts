import { expect, test } from '../../src/fixtures/baseTest';

test.describe('POST /api/pizza', () => {
  test('a vegetarian request never returns meat', async ({ userApi }) => {
    const { status, body } = await userApi.recommendPizza({ mustBeVegetarian: true });

    expect(status).toBe(200);
    expect(body).toBeVegetarian();
  });

  test('the vegetarian flag matches the ingredients', async ({ userApi }) => {
    // Several samples, because recommendations are random.
    for (let i = 0; i < 5; i++) {
      const { status, body } = await userApi.recommendPizza();
      expect(status).toBe(200);
      expect(body).toHaveConsistentVegetarianFlag();
    }
  });
});
