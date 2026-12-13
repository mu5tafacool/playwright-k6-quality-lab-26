// "My Cart": the items, the total and the way to checkout. Shows an empty state when there are none.
import { a11y, resourceId } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  content: resourceId('cartCL'),
  itemNames: resourceId('titleTV'),
  itemCount: resourceId('itemsTV'),
  total: resourceId('totalPriceTV'),
  removeItem: a11y('Removes product from cart'),
  proceedToCheckout: a11y('Confirms products for checkout'),
  emptyTitle: resourceId('noItemTitleTV'),
};

class CartScreen extends BaseScreen {
  protected readonly trait = locators.content;

  async itemNames(): Promise<string[]> {
    return this.textsOf(locators.itemNames);
  }

  /** The summary line, e.g. "2 Items". */
  async itemCount(): Promise<string> {
    return this.textOf(locators.itemCount);
  }

  async total(): Promise<string> {
    return this.textOf(locators.total);
  }

  async removeFirstItem(): Promise<void> {
    await this.tap(locators.removeItem);
  }

  async emptyStateTitle(): Promise<string> {
    return this.textOf(locators.emptyTitle);
  }

  async proceedToCheckout(): Promise<void> {
    await this.tap(locators.proceedToCheckout);
  }
}

export const cartScreen = new CartScreen();
