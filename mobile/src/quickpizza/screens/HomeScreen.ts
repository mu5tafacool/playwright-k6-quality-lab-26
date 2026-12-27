import { $ } from '@wdio/globals';

import { testId } from '../../selectors.ts';
import { testIds } from '../testIds.ts';
import { QuickPizzaScreen } from './QuickPizzaScreen.ts';

const locators = {
  screen: testId(testIds.home.screen),
  greeting: testId(testIds.home.greeting),
  signOut: testId(testIds.home.signOut),
  recommend: testId(testIds.home.recommend),
  pizzaName: testId(testIds.pizza.name),
  dough: testId(testIds.pizza.dough),
  ingredients: testId(testIds.pizza.ingredients),
  calories: testId(testIds.pizza.calories),
  vegetarian: testId(testIds.pizza.vegetarian),
  rate: testId(testIds.pizza.rate),
  rated: testId(testIds.pizza.rated),
};

class HomeScreen extends QuickPizzaScreen {
  protected readonly trait = locators.screen;

  async greeting(): Promise<string> {
    return this.textOf(locators.greeting);
  }

  async recommendPizza(): Promise<void> {
    await this.tap(locators.recommend);
  }

  /** The texts on the pizza card, as shown. */
  async recommendation() {
    return {
      name: await this.textOf(locators.pizzaName),
      dough: await this.textOf(locators.dough),
      ingredients: await this.textOf(locators.ingredients),
      calories: await this.textOf(locators.calories),
      vegetarian: await this.textOf(locators.vegetarian),
    };
  }

  async openRating(): Promise<void> {
    await this.tap(locators.rate);
  }

  /** The thank-you line that replaces the rate button. */
  async ratedMessage(): Promise<string> {
    return this.textOf(locators.rated);
  }

  /** Waits until the pizza on the card can be rated; fails when it stays rated. */
  async waitUntilRatable(): Promise<void> {
    await $(locators.rate).waitForDisplayed();
  }

  async signOut(): Promise<void> {
    await this.tap(locators.signOut);
  }
}

export const homeScreen = new HomeScreen();
