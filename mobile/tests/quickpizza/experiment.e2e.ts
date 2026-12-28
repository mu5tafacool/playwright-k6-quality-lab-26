import { expect } from '@wdio/globals';

import { breakAbServer, savedEvents, savedEventsAfterRating } from '@mobile/quickpizza/abServer.ts';
import { registerUser, savedRatings } from '@mobile/quickpizza/api.ts';
import { rateNewPizza, reopenApp, signInAsNewUser } from '@mobile/quickpizza/flows.ts';
import { homeScreen } from '@mobile/quickpizza/screens/HomeScreen.ts';
import { loginScreen } from '@mobile/quickpizza/screens/LoginScreen.ts';
import { tag, tagged } from '@mobile/tags.ts';

const oneButton = ['Recommend a pizza'];
const quickChoices = ['Vegetarian', 'Light', 'Recommend a pizza'];

// The scenarios and their reasons are in docs/ab-test.md.
describe(tagged('QuickPizza A/B test', tag.recommendation, tag.experiment), () => {
  it('shows group A the single recommend button', async () => {
    await signInAsNewUser('A');

    expect(await homeScreen.recommendButtons()).toEqual(oneButton);
  });

  it(tagged('shows group B the quick choices', tag.smoke), async () => {
    await signInAsNewUser('B');

    expect(await homeScreen.recommendButtons()).toEqual(quickChoices);
  });

  it('keeps the group after the app is closed and opened again', async () => {
    await signInAsNewUser('B');

    await reopenApp();

    await homeScreen.waitUntilShown();
    expect(await homeScreen.recommendButtons()).toEqual(quickChoices);
  });

  it('recommends vegetarian pizzas for "Vegetarian"', async () => {
    await signInAsNewUser('B');

    await homeScreen.chooseVegetarian();
    const first = await homeScreen.recommendation();
    // Twice, because about one in seven pizzas is vegetarian without asking for it.
    await homeScreen.chooseVegetarian();
    await homeScreen.waitUntilPizzaChanges(first.name);
    const second = await homeScreen.recommendation();

    expect([first.vegetarian, second.vegetarian]).toEqual(['Vegetarian: yes', 'Vegetarian: yes']);
  });

  it('recommends a pizza of at most 500 calories for "Light"', async () => {
    await signInAsNewUser('B');

    await homeScreen.chooseLight();

    const { calories } = await homeScreen.recommendation();
    expect(Number(calories.replace('Calories per slice: ', ''))).toBeLessThanOrEqual(500);
  });

  for (const variant of ['A', 'B'] as const) {
    it(`saves each step of a user in group ${variant} once`, async () => {
      const user = await signInAsNewUser(variant);

      await rateNewPizza();

      expect(await savedEventsAfterRating(user)).toEqual([
        { user: user.username, variant, name: 'variant_shown' },
        { user: user.username, variant, name: 'pizza_recommended' },
        { user: user.username, variant, name: 'pizza_rated' },
      ]);
    });
  }

  // These users belong to B, so seeing A proves that the app fell back.
  const noAnswer = [
    { problem: 'fails', fault: 'variant-error' },
    { problem: 'is too slow', fault: 'variant-slow' },
  ] as const;

  for (const { problem, fault } of noAnswer) {
    it(`shows A and saves no events when the A/B server ${problem}`, async () => {
      const user = await registerUser('B');
      await breakAbServer(user, fault);

      await loginScreen.signIn(user);
      await homeScreen.waitUntilShown();

      expect(await homeScreen.recommendButtons()).toEqual(oneButton);
      await rateNewPizza();
      expect(await savedEvents(user)).toEqual([]);
    });
  }

  it('lets the user rate when events cannot be saved', async () => {
    const user = await registerUser('B');
    await breakAbServer(user, 'events-error');

    await loginScreen.signIn(user);
    await rateNewPizza();

    expect(await savedRatings(user)).toEqual([{ pizzaName: expect.any(String), stars: 4 }]);
    expect(await savedEvents(user)).toEqual([]);
  });
});
