// iOS: XCUITest driver on a simulator. macOS with Xcode only. The driver starts the simulator
// itself. Pick another one by name: IOS_SIMULATOR="iPhone Air" npm run test:ios
import './use-ios.ts';

import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import { appPath, ensureApp } from '../src/app-files.ts';
import { startFreshApp } from '../src/flows/app.ts';
import { mobileRoot, sharedConfig } from './wdio.shared.conf.ts';

// The first run compiles WebDriverAgent (the helper app that taps and reads the screen) with
// Xcode, which takes minutes. Later runs reuse the build and start in seconds.
const FIRST_BUILD_TIMEOUT = 600_000;

interface Simulator {
  name: string;
  udid: string;
}

/** The simulator with this name on the newest iOS version, or a clear message instead of a timeout. */
function findSimulator(name: string): Simulator {
  let output: string;
  try {
    output = execFileSync('xcrun', ['simctl', 'list', 'devices', 'available', '--json'], {
      encoding: 'utf8',
    });
  } catch {
    throw new Error('iOS tests need macOS with Xcode and an iOS simulator (xcrun simctl failed).');
  }
  const { devices } = JSON.parse(output) as { devices: Record<string, Simulator[]> };
  const simulators = Object.keys(devices)
    .filter((runtime) => runtime.includes('.iOS-'))
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
    .flatMap((runtime) => devices[runtime] ?? []);
  const found = simulators.find((simulator) => simulator.name === name);
  if (!found) {
    const names = [...new Set(simulators.map((simulator) => simulator.name))].join(', ');
    throw new Error(`No simulator named "${name}". Set IOS_SIMULATOR to one of: ${names}`);
  }
  return found;
}

export const config: WebdriverIO.Config = {
  ...sharedConfig,
  // Screens are ported one by one; add a spec here once its screens know iOS.
  specs: [join(mobileRoot, 'tests/catalog.e2e.ts')],
  connectionRetryTimeout: FIRST_BUILD_TIMEOUT,
  capabilities: [
    {
      platformName: 'iOS',
      'appium:automationName': 'XCUITest',
      'appium:udid': findSimulator(process.env.IOS_SIMULATOR ?? 'iPhone 17').udid,
      'appium:app': appPath('ios'),
      'appium:wdaLaunchTimeout': FIRST_BUILD_TIMEOUT,
      'appium:newCommandTimeout': 120,
    },
  ],

  // Runs once before any session: downloads the pinned app if missing.
  onPrepare: async () => {
    await ensureApp('ios');
  },

  beforeTest: startFreshApp,
};
