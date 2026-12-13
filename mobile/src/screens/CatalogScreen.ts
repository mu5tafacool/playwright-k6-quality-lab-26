// The product catalog: the first screen after launch.
// Locators use accessibility ids (`~...`), which Android and iOS both support.
import { $, $$ } from '@wdio/globals';

export class CatalogScreen {
  private get productList() {
    return $('~Displays all products of catalog');
  }

  private get productTitles() {
    return $$('~Product Title');
  }

  async waitUntilShown(): Promise<void> {
    await this.productList.waitForDisplayed();
  }

  async visibleProductNames(): Promise<string[]> {
    return this.productTitles.map((title) => title.getText());
  }
}

export const catalogScreen = new CatalogScreen();
