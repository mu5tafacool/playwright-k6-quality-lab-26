import { expect } from '@wdio/globals';

import { appHeader } from '@mobile/components/AppHeader.ts';
import { shippingAddress, testCard } from '@mobile/data/checkout.ts';
import { asTotal, backpack, deliveryFee, oneItemOrdered } from '@mobile/data/products.ts';
import { users } from '@mobile/data/users.ts';
import { addToCart, openCart } from '@mobile/flows/shopping.ts';
import { knownIssue } from '@mobile/known-issue.ts';
import { cartScreen } from '@mobile/screens/CartScreen.ts';
import { catalogScreen } from '@mobile/screens/CatalogScreen.ts';
import { checkoutCompleteScreen } from '@mobile/screens/checkout/CheckoutCompleteScreen.ts';
import { paymentScreen } from '@mobile/screens/checkout/PaymentScreen.ts';
import { reviewOrderScreen } from '@mobile/screens/checkout/ReviewOrderScreen.ts';
import { shippingAddressScreen } from '@mobile/screens/checkout/ShippingAddressScreen.ts';
import { loginScreen } from '@mobile/screens/LoginScreen.ts';
import { tag, tagged } from '@mobile/tags.ts';

/** Cart with one backpack → checkout → login: ends on the shipping address step. */
async function startCheckout(): Promise<void> {
  await addToCart(backpack.name);
  await openCart();
  await cartScreen.proceedToCheckout();
  await loginScreen.waitUntilShown();
  await loginScreen.logInAs(users.standard);
  await shippingAddressScreen.waitUntilShown();
}

/** From the shipping address step to the review step with valid data. */
async function reachReview(): Promise<void> {
  await shippingAddressScreen.enter(shippingAddress);
  await shippingAddressScreen.submit();
  await paymentScreen.waitUntilShown();
  await paymentScreen.enter(testCard);
  await paymentScreen.submit();
  await reviewOrderScreen.waitUntilShown();
}

describe(tagged('Checkout', tag.checkout), () => {
  it(
    tagged(
      'shows an error for each of the five required address fields',
      tag.shipping,
      tag.validation,
    ),
    async () => {
      await startCheckout();

      await shippingAddressScreen.submit();

      expect(await shippingAddressScreen.requiredFieldErrors()).toEqual({
        fullName: 'Please provide your full name.',
        addressLine1: 'Please provide your address.',
        city: 'Please provide your city.',
        zip: expect.stringMatching(/^Please provide your zip\.?$/),
        country: expect.stringMatching(/^Please provide your/),
      });
    },
  );

  knownIssue(
    'names the field in the missing country error',
    {
      issue: 27,
      on: 'android',
      bug: 'the message stops at "Please provide your"',
      tags: [tag.shipping, tag.validation],
    },
    async () => {
      await startCheckout();

      await shippingAddressScreen.submit();

      const { country } = await shippingAddressScreen.requiredFieldErrors();
      expect(country).toMatch(/country/i);
    },
  );

  it(
    tagged('places an order whose review matches the input', tag.smoke, tag.shipping, tag.payment),
    async () => {
      await startCheckout();
      await reachReview();

      expect(await reviewOrderScreen.summary()).toMatchObject({
        productName: backpack.name,
        recipient: shippingAddress.fullName,
        itemCount: oneItemOrdered,
        total: asTotal(backpack.priceValue + deliveryFee),
      });

      await reviewOrderScreen.placeOrder();
      await checkoutCompleteScreen.waitUntilShown();
      expect(await checkoutCompleteScreen.title()).toBe('Checkout Complete');
    },
  );

  knownIssue(
    'empties the cart after an order',
    { issue: 49, bug: 'the ordered items stay in the cart', on: 'ios', tags: [tag.payment] },
    async () => {
      await startCheckout();
      await reachReview();
      await reviewOrderScreen.placeOrder();
      await checkoutCompleteScreen.waitUntilShown();

      await checkoutCompleteScreen.continueShopping();
      await catalogScreen.waitUntilShown();
      expect(await appHeader.cartCount()).toBe(0);
    },
  );

  knownIssue(
    'masks the card number on the review screen',
    { issue: 29, bug: 'the full card number is shown', tags: [tag.payment, tag.security] },
    async () => {
      await startCheckout();
      await reachReview();

      const { cardNumber } = await reviewOrderScreen.summary();
      expect(cardNumber).toMatch(/^[•*\s]+\d{4}$/);
    },
  );
});
