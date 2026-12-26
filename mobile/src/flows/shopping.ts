// Multi-screen steps that many tests need as setup. Tests that are about these steps
// (login, cart) use the screens directly instead, so each behaviour is still tested on its own.
import { appHeader } from '../components/AppHeader.ts';
import { backpack } from '../data/products.ts';
import type { Credentials } from '../data/users.ts';
import { isIOS } from '../platform.ts';
import { cartScreen } from '../screens/CartScreen.ts';
import { catalogScreen } from '../screens/CatalogScreen.ts';
import { loginScreen } from '../screens/LoginScreen.ts';
import { menuScreen } from '../screens/MenuScreen.ts';
import { shippingAddressScreen } from '../screens/checkout/ShippingAddressScreen.ts';
import { productScreen } from '../screens/ProductScreen.ts';

export async function addToCart(productName: string, quantity = 1): Promise<void> {
  await catalogScreen.waitUntilShown();
  await catalogScreen.openProduct(productName);
  await productScreen.waitUntilShown();
  await productScreen.addToCart(quantity);
}

export async function openCart(): Promise<void> {
  await appHeader.openCart();
  await cartScreen.waitUntilShown();
}

export async function logInFromMenu(user: Credentials): Promise<void> {
  await appHeader.openMenu();
  await menuScreen.waitUntilShown();
  await menuScreen.openLogin();
  await loginScreen.waitUntilShown();
  await loginScreen.logInAs(user);
}

/**
 * Starts on the catalog. Android answers from the menu ("Log Out" is offered). The iOS menu item
 * has the same id and no text in both states, so there the proof is that checkout goes straight to
 * the address and does not ask for a login.
 */
export async function isSignedIn(): Promise<boolean> {
  if (!isIOS) {
    await appHeader.openMenu();
    await menuScreen.waitUntilShown();
    return menuScreen.showsLogOut();
  }
  await addToCart(backpack.name);
  await openCart();
  await cartScreen.proceedToCheckout();
  return shippingAddressScreen.appears();
}
