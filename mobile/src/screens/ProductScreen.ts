// Product detail: name, price, quantity and "Add to cart".
import { a11y, resourceId } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  addToCart: a11y('Tap to add product to cart'),
  increaseQuantity: a11y('Increase item quantity'),
  name: resourceId('productTV'),
  price: resourceId('priceTV'),
};

class ProductScreen extends BaseScreen {
  protected readonly trait = locators.addToCart;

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
