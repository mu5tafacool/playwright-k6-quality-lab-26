// Checkout step 1: shipping address.
import { validationAlert } from '../../components/ValidationAlert.ts';
import type { Address } from '../../data/checkout.ts';
import { byPlatform, isIOS } from '../../platform.ts';
import { a11y, iosButton, placeholder, resourceId } from '../../selectors.ts';
import { BaseScreen } from '../BaseScreen.ts';

const locators = {
  fullName: byPlatform({ android: resourceId('fullNameET'), ios: placeholder('Rebecca Winter') }),
  addressLine1: byPlatform({
    android: resourceId('address1ET'),
    ios: placeholder('Mandorley 112'),
  }),
  city: byPlatform({ android: resourceId('cityET'), ios: placeholder('Truro') }),
  zip: byPlatform({ android: resourceId('zipET'), ios: placeholder('89750') }),
  country: byPlatform({ android: resourceId('countryET'), ios: placeholder('United Kingdom') }),
  submit: byPlatform({
    android: a11y('Saves user info for checkout'),
    ios: iosButton('To Payment'),
  }),
};

/** Android: the message shown under each required field when it is left empty. */
const requiredFieldErrors = {
  fullName: resourceId('fullNameErrorTV'),
  addressLine1: resourceId('address1ErrorTV'),
  city: resourceId('cityErrorTV'),
  zip: resourceId('zipErrorTV'),
  country: resourceId('countryErrorTV'),
};

export type RequiredAddressField = keyof typeof requiredFieldErrors;

class ShippingAddressScreen extends BaseScreen {
  protected readonly trait = byPlatform({
    android: locators.fullName,
    ios: a11y('ShippingAddress-screen'),
  });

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

  /**
   * The validation message of every required field, after an empty form was submitted.
   * Android shows all of them at once. iOS shows the first one only, so each field is filled in
   * after its message is read, until the last one has complained.
   */
  async requiredFieldErrors(): Promise<Record<RequiredAddressField, string>> {
    const errors = {} as Record<RequiredAddressField, string>;
    for (const [field, locator] of Object.entries(requiredFieldErrors)) {
      const name = field as RequiredAddressField;
      if (!isIOS) {
        errors[name] = await this.textOf(locator);
        continue;
      }
      errors[name] = await validationAlert.readAndClose();
      if (name === 'country') break;
      await this.fill(locators[name], '1');
      await this.submit();
    }
    return errors;
  }
}

export const shippingAddressScreen = new ShippingAddressScreen();
