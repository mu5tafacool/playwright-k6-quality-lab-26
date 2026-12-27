import { expect } from '@wdio/globals';

import { signInAsNewUser } from '@mobile/quickpizza/flows.ts';
import { homeScreen } from '@mobile/quickpizza/screens/HomeScreen.ts';
import { tag, tagged } from '@mobile/tags.ts';

describe(tagged('QuickPizza recommendation', tag.recommendation), () => {
  it(tagged('recommends a pizza with all its details', tag.smoke), async () => {
    await signInAsNewUser();

    await homeScreen.recommendPizza();

    expect(await homeScreen.recommendation()).toEqual({
      name: expect.stringMatching(/\w+/),
      dough: expect.stringMatching(/^Dough: \w+/),
      ingredients: expect.stringMatching(/^Ingredients: \w+.*, \w+/),
      calories: expect.stringMatching(/^Calories per slice: [1-9]\d*$/),
      vegetarian: expect.stringMatching(/^Vegetarian: (yes|no)$/),
    });
  });
});
