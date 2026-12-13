// Checkout step 1: shipping address.
import type { Address } from '../../data/checkout.ts';
import { a11y, resourceId } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  fullName: resourceId('fullNameET'),
  addressLine1: resourceId('address1ET'),
  city: resourceId('cityET'),
  zip: resourceId('zipET'),
  country: resourceId('countryET'),
  submit: a11y('Saves user info for checkout'),
};

/** The message shown under each required field when it is left empty. */
const requiredFieldErrors = {
  fullName: resourceId('fullNameErrorTV'),
  addressLine1: resourceId('address1ErrorTV'),
  city: resourceId('cityErrorTV'),
  zip: resourceId('zipErrorTV'),
  country: resourceId('countryErrorTV'),
};

export type RequiredAddressField = keyof typeof requiredFieldErrors;

class ShippingAddressScreen extends BaseScreen {
  protected readonly trait = locators.fullName;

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

  /** The validation message of every required field, scrolling to each one if needed. */
  async requiredFieldErrors(): Promise<Record<RequiredAddressField, string>> {
    const errors = {} as Record<RequiredAddressField, string>;
    for (const [field, locator] of Object.entries(requiredFieldErrors)) {
      errors[field as RequiredAddressField] = await this.textOf(locator);
    }
    return errors;
  }
}

export const shippingAddressScreen = new ShippingAddressScreen();
