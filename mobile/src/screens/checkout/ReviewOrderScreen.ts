// Checkout step 3: review what will be ordered, then place the order.
import { byPlatform, isIOS } from '../../platform.ts';
import { a11y, iosButton, iosPredicate, iosProductName, resourceId } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  placeOrder: byPlatform({
    android: a11y('Completes the process of checkout'),
    ios: iosButton('Place Order'),
  }),
  productName: byPlatform({ android: resourceId('titleTV'), ios: iosProductName }),
  recipient: resourceId('fullNameTV'),
  cardNumber: byPlatform({
    android: resourceId('cardNumberTV'),
    // Digits or mask characters, so it is found with the bug and once the bug is fixed.
    ios: iosPredicate('type == "XCUIElementTypeStaticText" AND name MATCHES "[0-9•* ]{12,}"'),
  }),
  itemCount: resourceId('itemNumberTV'),
  total: resourceId('totalAmountTV'),
};

export interface OrderSummary {
  productName: string;
  recipient: string;
  cardNumber: string;
  itemCount: string;
  total: string;
}

class ReviewOrderScreen extends BaseScreen {
  protected readonly trait = locators.placeOrder;

  async summary(): Promise<OrderSummary> {
    if (isIOS) {
      const [recipient = ''] = await this.textsAfter('Delivery Address');
      const [itemCount = '', total = ''] = await this.textsAfter('Total:');
      const productName = await this.textOf(locators.productName);
      const cardNumber = await this.textOf(locators.cardNumber);
      return { productName, recipient, cardNumber, itemCount, total };
    }
    return {
      productName: await this.textOf(locators.productName),
      recipient: await this.textOf(locators.recipient),
      cardNumber: await this.textOf(locators.cardNumber),
      itemCount: await this.textOf(locators.itemCount),
      total: await this.textOf(locators.total),
    };
  }

  async placeOrder(): Promise<void> {
    await this.tap(locators.placeOrder);
  }
}

export const reviewOrderScreen = new ReviewOrderScreen();
