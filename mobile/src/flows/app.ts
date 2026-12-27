// App lifecycle, the same for every app and platform; only the name of the argument differs.
import { browser } from '@wdio/globals';

import { byPlatform } from '../platform.ts';
import type { BaseScreen } from '../screens/BaseScreen.ts';

// A cold start (the first launch after the device boots) can take far longer than a screen
// change: the nightly once spent more than 10 s on it. Only the launch gets this long wait.
const APP_LAUNCH_TIMEOUT = 45_000;

export interface AppUnderTest {
  /** Package name on Android, bundle id on iOS. */
  appId: string;
  /** What a user sees after installing the app. */
  firstScreen: BaseScreen;
  /** Clears what the app keeps outside its own data. */
  clearMore?: () => Promise<void>;
}

const idOf = ({ appId }: AppUnderTest): Record<string, string> =>
  byPlatform<Record<string, string>>({ android: { appId }, ios: { bundleId: appId } });

async function clearAndLaunch(app: AppUnderTest): Promise<void> {
  await browser.execute('mobile: clearApp', idOf(app));
  await app.clearMore?.();
  await browser.execute('mobile: activateApp', idOf(app));
  await app.firstScreen.waitUntilShown(APP_LAUNCH_TIMEOUT);
}

/** Closes the app and opens it again with its data, like a user who comes back later. */
export async function restartApp(app: AppUnderTest): Promise<void> {
  await browser.execute('mobile: terminateApp', idOf(app));
  await browser.execute('mobile: activateApp', idOf(app));
}

const reason = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).split('\n')[0]!;

/**
 * Clears the app data and opens the app again: no cart, no signed-in user left over from another
 * test. Returns once the first screen is shown, so a slow launch is never blamed on a test.
 * A busy CI machine can miss the first launch, so it is tried once more, and the log says so.
 */
export async function startFreshApp(app: AppUnderTest): Promise<void> {
  try {
    await clearAndLaunch(app);
    return;
  } catch (error) {
    console.warn(`App start failed, trying once more: ${reason(error)}`);
  }
  try {
    await clearAndLaunch(app);
  } catch (error) {
    throw new Error(
      `The app did not start in two tries, so this test and the rest of its file did not run: ${reason(error)}`,
      { cause: error },
    );
  }
}
