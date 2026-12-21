// Checkout step 2: card details.
import type { Card } from '../../data/checkout.ts';
import { byPlatform } from '../../platform.ts';
import { a11y, iosButton, placeholder, resourceId } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  cardNumber: byPlatform({
    android: resourceId('cardNumberET'),
    ios: placeholder('3258 1265 7568 7896'),
  }),
  holderName: byPlatform({ android: resourceId('nameET'), ios: placeholder('Maxim Winter') }),
  expiry: byPlatform({ android: resourceId('expirationDateET'), ios: placeholder('03/25') }),
  securityCode: byPlatform({ android: resourceId('securityCodeET'), ios: placeholder('123') }),
  submit: byPlatform({ android: resourceId('paymentBtn'), ios: iosButton('Review Order') }),
};

class PaymentScreen extends BaseScreen {
  protected readonly trait = byPlatform({
    android: locators.cardNumber,
    ios: a11y('Payment-screen'),
  });

  async enter(card: Card): Promise<void> {
    await this.fill(locators.holderName, card.holderName);
    await this.fill(locators.cardNumber, card.number);
    await this.fill(locators.expiry, card.expiry);
    await this.fill(locators.securityCode, card.securityCode);
  }

  async submit(): Promise<void> {
    await this.tap(locators.submit);
  }
}

export const paymentScreen = new PaymentScreen();
