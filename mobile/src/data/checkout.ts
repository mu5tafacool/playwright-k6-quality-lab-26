// Checkout test data. The card number is the public Visa test number used by payment providers
// in test mode; the demo app has no payment backend, so nothing is ever charged.
export interface Address {
  fullName: string;
  addressLine1: string;
  city: string;
  zip: string;
  country: string;
}

export interface Card {
  holderName: string;
  number: string;
  /** MMYY, as typed; the app formats it as MM/YY. */
  expiry: string;
  securityCode: string;
}

export const shippingAddress: Address = {
  fullName: 'Test User',
  addressLine1: 'Main Street 1',
  city: 'Istanbul',
  zip: '34000',
  country: 'Turkey',
};

export const testCard: Card = {
  holderName: 'Test User',
  number: '4111111111111111',
  expiry: '1230',
  securityCode: '123',
};
