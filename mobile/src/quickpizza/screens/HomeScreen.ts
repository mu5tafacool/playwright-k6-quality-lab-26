import { $, browser } from '@wdio/globals';

import { byPlatform } from '../../platform.ts';
import { testId } from '../../selectors.ts';
import { testIds } from '../testIds.ts';
import { QuickPizzaScreen } from './QuickPizzaScreen.ts';

const locators = {
  screen: testId(testIds.home.screen),
  greeting: testId(testIds.home.greeting),
  signOut: testId(testIds.home.signOut),
  recommend: testId(testIds.home.recommend),
  quickVegetarian: testId(testIds.home.quickVegetarian),
  quickLight: testId(testIds.home.quickLight),
  pizzaName: testId(testIds.pizza.name),
  dough: testId(testIds.pizza.dough),
  ingredients: testId(testIds.pizza.ingredients),
  calories: testId(testIds.pizza.calories),
  vegetarian: testId(testIds.pizza.vegetarian),
  rate: testId(testIds.pizza.rate),
  rated: testId(testIds.pizza.rated),
};

const labelAttribute = byPlatform({ android: 'content-desc', ios: 'label' });

class HomeScreen extends QuickPizzaScreen {
  protected readonly trait = locators.screen;

  async greeting(): Promise<string> {
    return this.textOf(locators.greeting);
  }

  async recommendPizza(): Promise<void> {
    await this.tap(locators.recommend);
  }

  async chooseVegetarian(): Promise<void> {
    await this.tap(locators.quickVegetarian);
  }

  async chooseLight(): Promise<void> {
    await this.tap(locators.quickLight);
  }

  /**
   * The buttons a user can ask for a pizza with, by their labels. The quick choices are drawn
   * together with the recommend button, so once that one is shown the answer is final.
   */
  async recommendButtons(): Promise<string[]> {
    await $(locators.recommend).waitForDisplayed();
    const { quickVegetarian, quickLight, recommend } = locators;
    const labels: string[] = [];
    for (const locator of [quickVegetarian, quickLight, recommend]) {
      const button = await $(locator);
      if (await button.isDisplayed()) {
        labels.push((await button.getAttribute(labelAttribute)) ?? '');
      }
    }
    return labels;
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

  /** Waits until the card shows another pizza than this one. */
  async waitUntilPizzaChanges(from: string): Promise<void> {
    await browser.waitUntil(async () => (await $(locators.pizzaName).getText()) !== from, {
      timeoutMsg: `The card still shows "${from}"`,
    });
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
