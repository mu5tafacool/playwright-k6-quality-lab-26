// The header shown on every screen: side menu, cart button and cart badge.
import { $ } from '@wdio/globals';

import { a11y, resourceId } from '../selectors.ts';

const locators = {
  menuButton: a11y('View menu'),
  cartButton: a11y('View cart'),
  cartBadge: resourceId('cartTV'),
};

export const appHeader = {
  async openMenu(): Promise<void> {
    await $(locators.menuButton).click();
  },

  async openCart(): Promise<void> {
    await $(locators.cartButton).click();
  },

  /** Number on the cart badge; the badge is hidden when the cart is empty. */
  async cartCount(): Promise<number> {
    const badge = $(locators.cartBadge);
    return (await badge.isExisting()) ? Number(await badge.getText()) : 0;
  },
};
