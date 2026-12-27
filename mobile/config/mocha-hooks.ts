// Runs before every test on both platforms. Each app has a small hooks.*.ts file with its own
// values, loaded through mochaOpts.require.
// This is a Mocha hook on purpose: WebdriverIO only logs an error thrown in its own `beforeTest`
// hook and runs the test anyway, so a failed app start would stay green.
import type { Context } from 'mocha';

import { startFreshApp, type AppUnderTest } from '../src/flows/app.ts';
import { saveResult } from './report.ts';
import type { Suite } from './wdio.shared.conf.ts';

// Room for two slow launches, so the clear error of the launch is shown and not a Mocha timeout.
const FRESH_APP_TIMEOUT = 300_000;

export const freshAppHooks = (app: AppUnderTest, { reportsDir }: Suite) => ({
  async beforeEach(this: Context): Promise<void> {
    this.timeout(FRESH_APP_TIMEOUT);
    const start = Date.now();
    try {
      await startFreshApp(app);
    } catch (error) {
      // Mocha skips the rest of the file after a failed hook, and `afterTest` never runs for this
      // test, so its result and evidence are saved here.
      const test = this.currentTest;
      await saveResult(
        reportsDir,
        { parent: test?.parent?.title ?? '', title: test?.title ?? 'unknown test' },
        { passed: false, duration: Date.now() - start, error },
      );
      throw error;
    }
  },
});
