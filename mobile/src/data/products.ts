import { byPlatform } from '../platform.ts';

// Catalog facts of the pinned app build (app.config.json). A new app version may change them.
export const backpack = {
  // The iOS app lists every colour as its own product.
  name: byPlatform({ android: 'Sauce Labs Backpack', ios: 'Sauce Labs Backpack - Black' }),
  price: '$ 29.99',
  priceValue: 29.99,
};

/** Flat delivery fee the app adds at review time. */
export const deliveryFee = 5.99;

/** Formats a total the way the app shows it: "$ 59.98" on Android, "$59.98" on iOS. */
export const asTotal = (value: number): string =>
  `${byPlatform({ android: '$ ', ios: '$' })}${value.toFixed(2)}`;

/** The item count on the review screen when one product is ordered. */
export const oneItemOrdered = byPlatform({ android: '1 Items', ios: '1item' });
