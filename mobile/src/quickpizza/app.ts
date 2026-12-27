import { browser } from '@wdio/globals';

import appJson from '../../../apps/quickpizza-mobile/app.json';
import type { AppUnderTest } from '../flows/app.ts';
import { byPlatform, isIOS } from '../platform.ts';
import { loginScreen } from './screens/LoginScreen.ts';

const { android, ios } = appJson.expo;

export const quickPizzaApp: AppUnderTest = {
  appId: byPlatform({ android: android.package, ios: ios.bundleIdentifier }),
  firstScreen: loginScreen,
  // The session is in the iOS Keychain, which outlives the app's data and even the app itself.
  clearMore: async () => {
    if (isIOS) await browser.execute('mobile: clearKeychains');
  },
};
