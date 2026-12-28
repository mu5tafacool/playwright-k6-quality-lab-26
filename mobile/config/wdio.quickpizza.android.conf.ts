// Our own QuickPizza app (apps/quickpizza-mobile) on Android.
import { androidConfig } from './android.ts';
import { builtApp, prepareQuickPizza } from './quickpizza.ts';
import { quickPizzaSuite } from './wdio.shared.conf.ts';

export const config = androidConfig(quickPizzaSuite, {
  path: builtApp('android'),
  capabilities: {
    // Without this, Appium keeps an installed app of the same version, so a new build of our app
    // would not be installed and the tests would run against the old one.
    'appium:enforceAppInstall': true,
  },
  prepare: () => prepareQuickPizza('android'),
});
