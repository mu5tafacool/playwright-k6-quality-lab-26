import { expect as base } from '@playwright/test';
import type { PizzaRecommendation } from '../api/types';

/** Domain assertions so tests read like business rules. */
export const expect = base.extend({
  toBeVegetarian(received: PizzaRecommendation) {
    const meat = received.pizza.ingredients.filter((i) => !i.vegetarian).map((i) => i.name);
    const pass = received.vegetarian && meat.length === 0;
    return {
      pass,
      name: 'toBeVegetarian',
      message: () =>
        pass
          ? `expected "${received.pizza.name}" not to be vegetarian`
          : `expected "${received.pizza.name}" to be vegetarian, ` +
            `flag=${received.vegetarian}, non-vegetarian ingredients: ${meat.join(', ') || 'none'}`,
    };
  },

  /** The top-level `vegetarian` flag must agree with the ingredient list. */
  toHaveConsistentVegetarianFlag(received: PizzaRecommendation) {
    const allVegetarian = received.pizza.ingredients.every((i) => i.vegetarian);
    const pass = received.vegetarian === allVegetarian;
    return {
      pass,
      name: 'toHaveConsistentVegetarianFlag',
      message: () =>
        `vegetarian flag is ${received.vegetarian} but ingredients say ${allVegetarian} ` +
        `for "${received.pizza.name}"`,
    };
  },
});
