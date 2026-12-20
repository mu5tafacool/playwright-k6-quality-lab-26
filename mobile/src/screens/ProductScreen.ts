// Product detail: name, price, quantity and "Add to cart".
import { byPlatform } from '../platform.ts';
import { a11y, iosPredicate, resourceId } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  addToCart: byPlatform({
    android: a11y('Tap to add product to cart'),
    ios: a11y('AddToCart'),
  }),
  increaseQuantity: byPlatform({
    android: a11y('Increase item quantity'),
    ios: a11y('AddPlus Icons'),
  }),
  screen: byPlatform({
    android: resourceId('productTV'),
    ios: a11y('ProductDetails-screen'),
  }),
  // The iOS app gives the name no id, so it is found by the brand it starts with.
  name: byPlatform({
    android: resourceId('productTV'),
    ios: iosPredicate('type == "XCUIElementTypeStaticText" AND name BEGINSWITH "Sauce Labs"'),
  }),
  price: byPlatform({ android: resourceId('priceTV'), ios: a11y('Price') }),
};

class ProductScreen extends BaseScreen {
  protected readonly trait = locators.screen;

  async name(): Promise<string> {
    return this.textOf(locators.name);
  }

  async price(): Promise<string> {
    return this.textOf(locators.price);
  }

  /** Adds the product; the quantity starts at 1 on this screen. */
  async addToCart(quantity = 1): Promise<void> {
    for (let added = 1; added < quantity; added++) await this.tap(locators.increaseQuantity);
    await this.tap(locators.addToCart);
  }
}

export const productScreen = new ProductScreen();
