// The Sauce Labs demo app on iOS.
import './use-ios.ts';

import { appPath, ensureApp } from '../src/app-files.ts';
import { iosConfig } from './ios.ts';
import { sauceLabsSuite } from './wdio.shared.conf.ts';

export const config = iosConfig(sauceLabsSuite, {
  path: appPath('ios'),
  // An iPad, because this app cannot close the iPhone keyboard, which then covers the submit buttons.
  simulator: 'iPad mini (A17 Pro)',
  // Downloads the pinned app if it is missing.
  prepare: async () => void (await ensureApp('ios')),
});
