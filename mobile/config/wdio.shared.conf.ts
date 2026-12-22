// Settings every platform shares. Platform files (wdio.android.conf.ts, wdio.ios.conf.ts)
// add only their capabilities, so a new platform never copies runner, reporter or timeout setup.
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { reportHooks } from './report.ts';

const mobileRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const reportsDir = join(mobileRoot, 'reports');

// npm workspaces install the Appium drivers in the repo root's node_modules, and Appium looks for
// drivers in APPIUM_HOME. Pointing it at the repo root makes the locked driver version visible.
process.env.APPIUM_HOME ??= resolve(mobileRoot, '..');

export const sharedConfig: WebdriverIO.Config = {
  runner: 'local',
  specs: [join(mobileRoot, 'tests/**/*.e2e.ts')],
  // One device, one session at a time. Raise together with the number of devices.
  maxInstances: 1,
  capabilities: [],

  logLevel: 'warn',
  outputDir: join(reportsDir, 'logs'),
  waitforTimeout: 10_000,
  connectionRetryTimeout: 120_000,
  connectionRetryCount: 1,

  services: [
    [
      'appium',
      {
        // Started and stopped by the test run, so nobody has to run an Appium server by hand.
        args: { address: '127.0.0.1', port: 4723 },
        logPath: join(reportsDir, 'logs'),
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
    require: [join(mobileRoot, 'config/mocha-hooks.ts')],
  },
  reporters: ['spec'],

  // A failed test saves a screenshot and the UI tree; the run ends with reports/summary.md.
  ...reportHooks(reportsDir),
};
