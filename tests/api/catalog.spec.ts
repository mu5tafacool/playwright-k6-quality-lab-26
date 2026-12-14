import type { IngredientType } from '@/api/types';
import { expect, tag, test } from '@/fixtures/baseTest';

test.describe('Catalog', { tag: [tag.catalog] }, () => {
  test('the seeded tools are listed', { tag: [tag.smoke] }, async ({ userApi }) => {
    const { status, body } = await userApi.listTools();

    expect(status).toBe(200);
    expect(body.tools).toEqual(expect.arrayContaining(['Knife', 'Pizza cutter', 'Scissors']));
  });

  test('every dough has a name and positive calories', async ({ userApi }) => {
    const { status, body } = await userApi.listDoughs();

    expect(status).toBe(200);
    expect(body.doughs.length).toBeGreaterThan(0);
    for (const dough of body.doughs) {
      expect(dough).toEqual({
        ID: expect.any(Number),
        name: expect.any(String),
        caloriesPerSlice: expect.any(Number),
      });
      expect(dough.caloriesPerSlice).toBeGreaterThan(0);
    }
  });

  const types: IngredientType[] = ['olive_oil', 'tomato', 'mozzarella', 'topping'];
  for (const type of types) {
    test(`ingredients of type "${type}" are listed`, async ({ userApi }) => {
      const { status, body } = await userApi.listIngredients(type);

      expect(status).toBe(200);
      expect(body.ingredients.length).toBeGreaterThan(0);
    });
  }

  test('only toppings can be non-vegetarian', async ({ userApi }) => {
    const bases = await Promise.all(
      (['olive_oil', 'tomato', 'mozzarella'] as const).map((t) => userApi.listIngredients(t)),
    );

    for (const { body } of bases) {
      for (const ingredient of body.ingredients) {
        expect.soft(ingredient.vegetarian, ingredient.name).toBe(true);
      }
    }
  });

  test('an unknown ingredient type is rejected', { tag: [tag.validation] }, async ({ userApi }) => {
    const { status } = await userApi.listIngredients('cheese');

    expect(status).toBe(400);
  });
});
