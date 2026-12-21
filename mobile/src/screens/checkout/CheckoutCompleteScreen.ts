// Checkout step 4: the order confirmation.
import { byPlatform } from '../../platform.ts';
import { a11y, resourceId } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  title: byPlatform({ android: resourceId('completeTV'), ios: a11y('Checkout Complete') }),
  continueShopping: byPlatform({
    android: a11y('Tap to open catalog'),
    ios: a11y('ContinueShopping'),
  }),
};

class CheckoutCompleteScreen extends BaseScreen {
  protected readonly trait = locators.title;

  async title(): Promise<string> {
    return this.textOf(locators.title);
  }

  async continueShopping(): Promise<void> {
    await this.tap(locators.continueShopping);
  }
}

export const checkoutCompleteScreen = new CheckoutCompleteScreen();
