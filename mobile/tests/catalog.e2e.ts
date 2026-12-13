import { expect } from '@wdio/globals';

import { backpack } from '@mobile/data/products.ts';
import { catalogScreen } from '@mobile/screens/CatalogScreen.ts';
import { productScreen } from '@mobile/screens/ProductScreen.ts';

describe('Catalog', () => {
  it('opens on the product catalog with products listed', async () => {
    await catalogScreen.waitUntilShown();

    expect(await catalogScreen.visibleProductNames()).toContain(backpack.name);
  });

  it('shows the same name and price on the product page as in the catalog', async () => {
    await catalogScreen.waitUntilShown();
    await catalogScreen.openProduct(backpack.name);
    await productScreen.waitUntilShown();

    expect(await productScreen.name()).toBe(backpack.name);
    expect(await productScreen.price()).toBe(backpack.price);
  });
});
