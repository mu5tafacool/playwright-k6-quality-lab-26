import { expect as base, type Page } from '@playwright/test';
import type { PizzaRecommendation } from '../api/types';
import { findA11yViolations, type A11yScope } from '../utils/a11y';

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

  /** Scans the current state of the page with axe; open panels and results first. */
  async toHaveNoA11yViolations(page: Page, scope?: A11yScope) {
    const violations = await findA11yViolations(page, scope);
    const pass = violations.length === 0;
    return {
      pass,
      name: 'toHaveNoA11yViolations',
      message: () =>
        pass
          ? `expected accessibility violations on ${page.url()}, found none`
          : `accessibility violations on ${page.url()}:\n${violations.join('\n')}`,
    };
  },
});
