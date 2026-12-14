import type { QuickPizzaClient } from '@/api/QuickPizzaClient';
import { buildUnknownToken, buildUser } from '@/data/userFactory';
import { expect, tag, test } from '@/fixtures/baseTest';

async function freshPizzaId(api: QuickPizzaClient): Promise<number> {
  const { status, body } = await api.recommendPizza();
  expect(status, 'precondition: a pizza to rate').toBe(200);
  return body.pizza.id;
}

test.describe('Ratings', { tag: [tag.ratings] }, () => {
  test(
    'full lifecycle: create, read, update, delete',
    { tag: [tag.smoke] },
    async ({ userApi }) => {
      const pizzaId = await freshPizzaId(userApi);

      const created = await test.step('create', async () => {
        const { status, body } = await userApi.rate(pizzaId, 4);
        expect(status).toBe(201);
        expect(body).toEqual({ id: expect.any(Number), stars: 4, pizza_id: pizzaId });
        return body;
      });

      await test.step('read: in the list and by id', async () => {
        const list = await userApi.listRatings();
        expect(list.body.ratings).toContainEqual(created);

        const single = await userApi.getRating(created.id);
        expect(single.status).toBe(200);
        expect(single.body).toEqual(created);
      });

      await test.step('update the stars', async () => {
        const { status, body } = await userApi.updateRating(created.id, 2);
        expect(status).toBe(200);
        expect(body.stars).toBe(2);
      });

      await test.step('delete, then it is gone', async () => {
        const deleted = await userApi.deleteRating(created.id);
        expect(deleted.status).toBe(204);

        const after = await userApi.getRating(created.id);
        expect(after.status).toBe(404);
      });
    },
  );

  for (const stars of [0, 6]) {
    test(
      `${stars} stars is outside 1..5 and is rejected`,
      { tag: [tag.validation] },
      async ({ userApi }) => {
        const pizzaId = await freshPizzaId(userApi);

        const { status, body } = await userApi.rate(pizzaId, stars);

        expect(status).toBe(400);
        expect(body.error).toMatch(/between 1 and 5/);
      },
    );
  }

  test(
    'rating a pizza that does not exist is rejected',
    { tag: [tag.validation] },
    async ({ userApi }) => {
      const { status, body } = await userApi.rate(999_999_999, 3);

      expect(status).toBe(400);
      expect(body.error).toMatch(/not found/);
    },
  );

  test(
    "one user cannot see, change or delete another user's rating",
    { tag: [tag.security] },
    async ({ userApi, anonymousApi }) => {
      const pizzaId = await freshPizzaId(userApi);
      const { body: mine } = await userApi.rate(pizzaId, 5);
      const otherUser = await anonymousApi.signUpAndLogin(buildUser());

      const [list, read, update, remove] = await Promise.all([
        otherUser.listRatings(),
        otherUser.getRating(mine.id),
        otherUser.updateRating(mine.id, 1),
        otherUser.deleteRating(mine.id),
      ]);

      expect.soft(list.body.ratings, 'list').not.toContainEqual(mine);
      expect.soft(read.status, 'read').toBe(404);
      expect.soft(update.status, 'update').toBeGreaterThanOrEqual(400);
      expect.soft(remove.status, 'delete').toBeGreaterThanOrEqual(400);

      // The owner's rating must be untouched.
      const owner = await userApi.getRating(mine.id);
      expect(owner.body).toEqual(mine);
    },
  );

  test(
    'the shared default user may not delete ratings',
    { tag: [tag.security] },
    async ({ userApi, anonymousApi }) => {
      const pizzaId = await freshPizzaId(userApi);
      const { body: rating } = await userApi.rate(pizzaId, 3);

      const { status, body } = await anonymousApi
        .withToken(buildUnknownToken())
        .deleteRating(rating.id);

      expect(status).toBe(403);
      expect(body.error).toMatch(/default user/);
    },
  );
});
