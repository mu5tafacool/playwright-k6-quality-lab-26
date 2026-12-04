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

  test('a custom name is used for the pizza', async ({ userApi }) => {
    const { status, body } = await userApi.recommendPizza({ customName: 'QA Special' });

    expect(status).toBe(200);
    expect(body.pizza.name).toBe('QA Special');
  });

  test('an excluded tool is never chosen', async ({ userApi }) => {
    for (let i = 0; i < 5; i++) {
      const { status, body } = await userApi.recommendPizza({ excludedTools: ['Knife'] });
      expect(status).toBe(200);
      expect(body.pizza.tool).not.toBe('Knife');
    }
  });

  test('an excluded ingredient is never used', async ({ userApi }) => {
    for (let i = 0; i < 5; i++) {
      const { status, body } = await userApi.recommendPizza({ excludedIngredients: ['Pepperoni'] });
      expect(status).toBe(200);
      expect(body.pizza.ingredients.map((x) => x.name)).not.toContain('Pepperoni');
    }
  });

  test('known issue: excluding every tool returns 500 instead of a client error', async ({
    userApi,
  }) => {
    // Found while writing this suite. Marked as expected-to-fail so the run stays green
    // and the report shows it; if the app is fixed, this test starts "passing unexpectedly"
    // and Playwright flags it, which is our cue to turn it into a normal test.
    test.fail();
    test.info().annotations.push({
      type: 'known issue',
      description: 'POST /api/pizza with all tools excluded responds 500; expected 4xx',
    });

    const { status } = await userApi.recommendPizza({
      excludedTools: ['Knife', 'Pizza cutter', 'Scissors'],
    });

    expect(status).toBeLessThan(500);
  });
});
