import { expect } from '@wdio/globals';

import { appHeader } from '@mobile/components/AppHeader.ts';
import { asPrice, backpack } from '@mobile/data/products.ts';
import { addToCart, openCart } from '@mobile/flows/shopping.ts';
import { cartScreen } from '@mobile/screens/CartScreen.ts';
import { tag, tagged } from '@mobile/tags.ts';

describe(tagged('Cart', tag.cart), () => {
  it(tagged('adds a product with its quantity and totals the price', tag.smoke), async () => {
    await addToCart(backpack.name, 2);

    expect(await appHeader.cartCount()).toBe(2);

    await openCart();
    expect(await cartScreen.itemNames()).toEqual([backpack.name]);
    expect(await cartScreen.itemCount()).toBe('2 Items');
    expect(await cartScreen.total()).toBe(asPrice(backpack.priceValue * 2));
  });

  it('shows the empty state after the last item is removed', async () => {
    await addToCart(backpack.name);
    await openCart();

    await cartScreen.removeFirstItem();

    expect(await cartScreen.emptyStateTitle()).toBe('No Items');
    expect(await appHeader.cartCount()).toBe(0);
  });
});
