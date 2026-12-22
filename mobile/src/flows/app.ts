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

async function clearAndLaunch(): Promise<void> {
  await browser.execute('mobile: clearApp', app);
  await browser.execute('mobile: activateApp', app);
  await catalogScreen.waitUntilShown(APP_LAUNCH_TIMEOUT);
}

const reason = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).split('\n')[0]!;

/**
 * Clears the app data and opens the app again: no cart, no signed-in user left over from another
 * test. Returns once the first screen is shown, so a slow launch is never blamed on a test.
 * A busy CI machine can miss the first launch, so it is tried once more, and the log says so.
 */
export async function startFreshApp(): Promise<void> {
  try {
    await clearAndLaunch();
    return;
  } catch (error) {
    console.warn(`App start failed, trying once more: ${reason(error)}`);
  }
  try {
    await clearAndLaunch();
  } catch (error) {
    throw new Error(
      `The app did not start in two tries, so this test and the rest of its file did not run: ${reason(error)}`,
      { cause: error },
    );
  }
}
