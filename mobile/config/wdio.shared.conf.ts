// Settings that every app and platform shares. android.ts and ios.ts add the platform, the
// wdio.*.conf.ts files add the app, so a new one never copies runner, reporter or timeout setup.
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { reportHooks } from './report.ts';

const mobileRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** The tests of one app: which specs run, what happens before each of them, where results go. */
export interface Suite {
  /** Heading of the run summary. */
  title: string;
  specs: string;
  /** A file that exports `mochaHooks`, built with freshAppHooks(). */
  hooks: string;
  reportsDir: string;
}

export const sauceLabsSuite: Suite = {
  title: 'Mobile tests',
  specs: join(mobileRoot, 'tests/*.e2e.ts'),
  hooks: join(mobileRoot, 'config/hooks.saucelabs.ts'),
  reportsDir: join(mobileRoot, 'reports'),
};

export const quickPizzaSuite: Suite = {
  title: 'QuickPizza mobile tests',
  specs: join(mobileRoot, 'tests/quickpizza/*.e2e.ts'),
  hooks: join(mobileRoot, 'config/hooks.quickpizza.ts'),
  // Its own folder, so a run of one app never deletes the report of the other.
  reportsDir: join(mobileRoot, 'reports/quickpizza'),
};

// npm workspaces install the Appium drivers in the repo root's node_modules, and Appium looks for
// drivers in APPIUM_HOME. Pointing it at the repo root makes the locked driver version visible.
process.env.APPIUM_HOME ??= resolve(mobileRoot, '..');

export const sharedConfig = (suite: Suite): WebdriverIO.Config => ({
  runner: 'local',
  specs: [suite.specs],
  // One device, one session at a time. Raise together with the number of devices.
  maxInstances: 1,
  capabilities: [],

  logLevel: 'warn',
  outputDir: join(suite.reportsDir, 'logs'),
  waitforTimeout: 10_000,
  connectionRetryTimeout: 120_000,
  connectionRetryCount: 1,

  services: [
    [
      'appium',
      {
        // Started and stopped by the test run, so nobody has to run an Appium server by hand.
        args: { address: '127.0.0.1', port: 4723 },
        logPath: join(suite.reportsDir, 'logs'),
      },
    ],
  ],
  hostname: '127.0.0.1',
  port: 4723,

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    timeout: 120_000,
    // Every test starts with a fresh app.
    require: [suite.hooks],
  },
  reporters: ['spec'],

  // A failed test saves a screenshot and the UI tree; the run ends with summary.md.
  ...reportHooks(suite.reportsDir, suite.title),
});
