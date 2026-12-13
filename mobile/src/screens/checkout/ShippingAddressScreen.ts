// Checkout step 1: shipping address.
import type { Address } from '../../data/checkout.ts';
import { a11y, resourceId, resourceIdsEndingWith } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  fullName: resourceId('fullNameET'),
  addressLine1: resourceId('address1ET'),
  city: resourceId('cityET'),
  zip: resourceId('zipET'),
  country: resourceId('countryET'),
  submit: a11y('Saves user info for checkout'),
  errors: resourceIdsEndingWith('ErrorTV'),
};

class ShippingAddressScreen extends BaseScreen {
  protected readonly trait = locators.submit;

  async enter(address: Address): Promise<void> {
    await this.fill(locators.fullName, address.fullName);
    await this.fill(locators.addressLine1, address.addressLine1);
    await this.fill(locators.city, address.city);
    await this.fill(locators.zip, address.zip);
    await this.fill(locators.country, address.country);
  }

  async submit(): Promise<void> {
    await this.tap(locators.submit);
  }

  /** Every validation message on screen, top to bottom. */
  async errors(): Promise<string[]> {
    return this.textsOf(locators.errors);
  }
}

export const shippingAddressScreen = new ShippingAddressScreen();
