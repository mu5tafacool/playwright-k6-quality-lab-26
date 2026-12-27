// The Sauce Labs demo app on Android.
import { appPath, ensureApp } from '../src/app-files.ts';
import { androidConfig } from './android.ts';
import { sauceLabsSuite } from './wdio.shared.conf.ts';

export const config = androidConfig(sauceLabsSuite, {
  path: appPath('android'),
  capabilities: {
    // The app opens with a splash screen, then the catalog; wait for any of its activities.
    'appium:appWaitActivity': 'com.saucelabs.mydemoapp.android.view.activities.*',
  },
  // Downloads the pinned app if it is missing.
  prepare: async () => void (await ensureApp('android')),
});
