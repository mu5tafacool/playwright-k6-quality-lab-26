import { expect } from '@wdio/globals';

import { savedRatings } from '@mobile/quickpizza/api.ts';
import { openRatingOfNewPizza, signInAsNewUser } from '@mobile/quickpizza/flows.ts';
import { homeScreen } from '@mobile/quickpizza/screens/HomeScreen.ts';
import { ratingScreen } from '@mobile/quickpizza/screens/RatingScreen.ts';
import { tag, tagged } from '@mobile/tags.ts';

describe(tagged('QuickPizza rating', tag.ratings), () => {
  it(tagged('saves the stars for the right pizza and user', tag.smoke), async () => {
    const user = await signInAsNewUser();
    const pizzaName = await openRatingOfNewPizza();
    expect(await ratingScreen.pizzaName()).toBe(pizzaName);

    await ratingScreen.chooseStars(4);
    await ratingScreen.submit();

    expect(await homeScreen.ratedMessage()).toBe('Thanks! You gave 4 of 5 stars.');
    expect(await savedRatings(user)).toEqual([{ pizzaName, stars: 4 }]);
  });

  it(tagged('asks for stars when none are chosen and saves nothing', tag.validation), async () => {
    const user = await signInAsNewUser();
    await openRatingOfNewPizza();

    await ratingScreen.submit();

    expect(await ratingScreen.error()).toBe('Choose 1 to 5 stars.');
    expect(await savedRatings(user)).toEqual([]);
  });

  it('keeps the pizza unrated after going back', async () => {
    const user = await signInAsNewUser();
    const pizzaName = await openRatingOfNewPizza();

    await ratingScreen.chooseStars(2);
    await ratingScreen.goBack();

    await homeScreen.waitUntilRatable();
    expect((await homeScreen.recommendation()).name).toBe(pizzaName);
    expect(await savedRatings(user)).toEqual([]);
  });

  it('lets the user rate the next pizza too', async () => {
    const user = await signInAsNewUser();
    const first = await openRatingOfNewPizza();
    await ratingScreen.chooseStars(5);
    await ratingScreen.submit();
    await homeScreen.ratedMessage();

    await homeScreen.recommendPizza();
    await homeScreen.waitUntilRatable();
    const { name: second } = await homeScreen.recommendation();
    await homeScreen.openRating();
    await ratingScreen.chooseStars(1);
    await ratingScreen.submit();

    expect(await homeScreen.ratedMessage()).toBe('Thanks! You gave 1 of 5 stars.');
    expect(await savedRatings(user)).toEqual([
      { pizzaName: first, stars: 5 },
      { pizzaName: second, stars: 1 },
    ]);
  });
});
