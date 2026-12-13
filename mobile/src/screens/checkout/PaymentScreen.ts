// Checkout step 2: card details.
import type { Card } from '../../data/checkout.ts';
import { resourceId } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  cardNumber: resourceId('cardNumberET'),
  holderName: resourceId('nameET'),
  expiry: resourceId('expirationDateET'),
  securityCode: resourceId('securityCodeET'),
  submit: resourceId('paymentBtn'),
};

class PaymentScreen extends BaseScreen {
  protected readonly trait = locators.cardNumber;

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
