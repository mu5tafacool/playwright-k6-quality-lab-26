// "My Cart": the items, the total and the way to checkout. Shows an empty state when there are none.
import { byPlatform, isIOS } from '../platform.ts';
import { a11y, iosButton, iosProductName, resourceId } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  content: byPlatform({ android: resourceId('cartCL'), ios: a11y('Cart-screen') }),
  itemNames: byPlatform({ android: resourceId('titleTV'), ios: iosProductName }),
  itemCount: resourceId('itemsTV'),
  total: resourceId('totalPriceTV'),
  removeItem: byPlatform({
    android: a11y('Removes product from cart'),
    ios: iosButton('Remove Item'),
  }),
  proceedToCheckout: byPlatform({
    android: a11y('Confirms products for checkout'),
    ios: a11y('ProceedToCheckout'),
  }),
  emptyTitle: byPlatform({ android: resourceId('noItemTitleTV'), ios: a11y('No Items') }),
};

class CartScreen extends BaseScreen {
  protected readonly trait = locators.content;

  async itemNames(): Promise<string[]> {
    return this.textsOf(locators.itemNames);
  }

  /** The summary line, e.g. "2 Items". */
  async itemCount(): Promise<string> {
    if (isIOS) return (await this.textsAfter('Total:'))[0] ?? '';
    return this.textOf(locators.itemCount);
  }

  async total(): Promise<string> {
    if (isIOS) return (await this.textsAfter('Total:'))[1] ?? '';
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
