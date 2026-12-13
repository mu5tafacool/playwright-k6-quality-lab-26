// Checkout step 3: review what will be ordered, then place the order.
import { a11y, resourceId } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  placeOrder: a11y('Completes the process of checkout'),
  productName: resourceId('titleTV'),
  recipient: resourceId('fullNameTV'),
  cardNumber: resourceId('cardNumberTV'),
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
