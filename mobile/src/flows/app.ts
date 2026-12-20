// App lifecycle, the same on both platforms; only the name of the argument differs.
import { browser } from '@wdio/globals';

import { appEntry } from '../app-files.ts';
import { byPlatform, currentPlatform } from '../platform.ts';
import { catalogScreen } from '../screens/CatalogScreen.ts';

// A cold start (the first launch after the device boots) can take far longer than a screen
// change: the nightly once spent more than 10 s on it. Only the launch gets this long wait.
const APP_LAUNCH_TIMEOUT = 45_000;

const { appId } = appEntry(currentPlatform);
const app = byPlatform<Record<string, string>>({
  android: { appId },
  ios: { bundleId: appId },
});

/**
 * Clears the app data and opens the app again: no cart, no signed-in user left over from another
 * test. Returns once the first screen is shown, so a slow launch is never blamed on a test.
 */
export async function startFreshApp(): Promise<void> {
  await browser.execute('mobile: clearApp', app);
  await browser.execute('mobile: activateApp', app);
  await catalogScreen.waitUntilShown(APP_LAUNCH_TIMEOUT);
}
