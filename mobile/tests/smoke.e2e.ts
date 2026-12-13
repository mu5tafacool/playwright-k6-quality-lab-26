import { expect } from '@wdio/globals';

import { catalogScreen } from '@mobile/screens/CatalogScreen.ts';

describe('App launch', () => {
  it('opens on the product catalog with products listed', async () => {
    await catalogScreen.waitUntilShown();

    const names = await catalogScreen.visibleProductNames();

    expect(names.length).toBeGreaterThan(0);
    expect(names).toContain('Sauce Labs Backpack');
  });
});
