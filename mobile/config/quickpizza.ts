// What a run against our own app needs: a build of it, a running QuickPizza and the A/B server.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { Platform } from '../src/app-files.ts';
import { startAbServer } from '../../tools/ab-server/server.ts';
import { SERVER_URL } from '../src/quickpizza/api.ts';

const buildDir = join(import.meta.dirname, '../../apps/quickpizza-mobile/build');

/** Where `npm run build:android` and `npm run build:ios` of the app leave their result. */
export const builtApp = (platform: Platform): string =>
  join(buildDir, platform === 'ios' ? 'QuickPizza.app' : 'QuickPizza.apk');

/**
 * Stops at once with the command to run, instead of failing every test for the same reason. Then
 * starts the A/B server, new for every run; it ends with the run.
 */
export async function prepareQuickPizza(platform: Platform): Promise<void> {
  if (!existsSync(builtApp(platform))) {
    throw new Error(
      `The app is not built. In apps/quickpizza-mobile run: npm ci && npm run build:${platform}`,
    );
  }
  try {
    await fetch(SERVER_URL, { signal: AbortSignal.timeout(3_000) });
  } catch {
    throw new Error(`QuickPizza is not reachable at ${SERVER_URL}. Start it: npm run app:up`);
  }
  (await startAbServer()).unref();
}
