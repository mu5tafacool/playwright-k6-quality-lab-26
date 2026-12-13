// The product catalog: the first screen after launch.
import { $$ } from '@wdio/globals';

import { a11y } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  productList: a11y('Displays all products of catalog'),
  productTitle: a11y('Product Title'),
  productImage: a11y('Product Image'),
};

class CatalogScreen extends BaseScreen {
  protected readonly trait = locators.productList;

  async visibleProductNames(): Promise<string[]> {
    return this.textsOf(locators.productTitle);
  }

  /** Opens a product by its name. The title is not tappable, so tap the image of the same card. */
  async openProduct(name: string): Promise<void> {
    const names = await this.visibleProductNames();
    const index = names.indexOf(name);
    if (index === -1) throw new Error(`"${name}" is not on screen. Visible: ${names.join(', ')}`);
    await $$(locators.productImage)[index].click();
  }
}

export const catalogScreen = new CatalogScreen();
