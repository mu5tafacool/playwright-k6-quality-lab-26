// Our own QuickPizza app (apps/quickpizza-mobile) on iOS.
import './use-ios.ts';

import { iosConfig } from './ios.ts';
import { builtApp, prepareQuickPizza } from './quickpizza.ts';
import { quickPizzaSuite } from './wdio.shared.conf.ts';

export const config = iosConfig(quickPizzaSuite, {
  path: builtApp('ios'),
  simulator: 'iPhone 17 Pro',
  capabilities: {
    // Otherwise iOS offers to save every password, in a sheet that covers the app.
    'appium:autoFillPasswords': false,
    // Keys per second. At the default 60, iOS lost a character in 9 of 72 tries while the keyboard
    // opened ("qa_x" became "q_x"); waiting for the keyboard first did not help, typing slower did.
    'appium:maxTypingFrequency': 20,
  },
  prepare: () => prepareQuickPizza('ios'),
});
