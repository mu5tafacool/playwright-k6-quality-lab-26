// Checkout step 4: the order confirmation.
import { a11y, resourceId } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  title: resourceId('completeTV'),
  continueShopping: a11y('Tap to open catalog'),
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
