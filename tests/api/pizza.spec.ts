import { expect, knownIssue, tag, test } from '@/fixtures/baseTest';

test.describe('POST /api/pizza', { tag: [tag.recommendation] }, () => {
  test('a vegetarian request never returns meat', { tag: [tag.smoke] }, async ({ userApi }) => {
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

  // Found while writing this suite. test.fail() keeps the run green and the report shows it;
  // once the app is fixed the test "passes unexpectedly" and Playwright flags it, which is the
  // cue to turn it into a normal test.
  test.fail(
    'excluding every tool is a client error, not a crash',
    knownIssue(
      3,
      'POST /api/pizza with all tools excluded responds 500; expected 4xx',
      tag.validation,
    ),
    async ({ userApi }) => {
      const { status } = await userApi.recommendPizza({
        excludedTools: ['Knife', 'Pizza cutter', 'Scissors'],
      });

      expect(status).toBeLessThan(500);
    },
  );
});
