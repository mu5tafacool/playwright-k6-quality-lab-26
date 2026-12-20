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

/** Formats a number the way the app shows prices: "$ 59.98". */
export const asPrice = (value: number): string => `$ ${value.toFixed(2)}`;
