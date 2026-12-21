// Shown on every screen: menu, cart button and cart badge. A header on Android, a tab bar on iOS.
import { $ } from '@wdio/globals';

import { byPlatform } from '../platform.ts';
import { a11y, iosPredicate, resourceId } from '../selectors.ts';

const locators = {
  menuButton: byPlatform({ android: a11y('View menu'), ios: a11y('More-tab-item') }),
  cartButton: byPlatform({ android: a11y('View cart'), ios: a11y('Cart-tab-item') }),
  cartBadge: byPlatform({
    android: resourceId('cartTV'),
    // The badge has no id. It is the only number iOS reports as not visible (its tab covers it).
    ios: iosPredicate(
      'type == "XCUIElementTypeStaticText" AND name MATCHES "[0-9]+" AND visible == 0',
    ),
  }),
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
