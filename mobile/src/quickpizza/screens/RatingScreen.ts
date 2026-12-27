import { testId } from '../../selectors.ts';
import { testIds } from '../testIds.ts';
import { QuickPizzaScreen } from './QuickPizzaScreen.ts';

const locators = {
  screen: testId(testIds.rating.screen),
  pizzaName: testId(testIds.rating.pizzaName),
  star: (stars: number) => testId(testIds.rating.star(stars)),
  submit: testId(testIds.rating.submit),
  back: testId(testIds.rating.back),
  error: testId(testIds.rating.error),
};

class RatingScreen extends QuickPizzaScreen {
  protected readonly trait = locators.screen;

  async pizzaName(): Promise<string> {
    return this.textOf(locators.pizzaName);
  }

  async chooseStars(stars: number): Promise<void> {
    await this.tap(locators.star(stars));
  }

  async submit(): Promise<void> {
    await this.tap(locators.submit);
  }

  async goBack(): Promise<void> {
    await this.tap(locators.back);
  }

  async error(): Promise<string> {
    return this.textOf(locators.error);
  }
}

export const ratingScreen = new RatingScreen();
