// Android: UiAutomator2 driver on an emulator (or a device) that is already running.
// Pick a device with ANDROID_SERIAL (see `adb devices`); without it the first device is used.
import { execFileSync } from 'node:child_process';

import { sharedConfig, type Suite } from './wdio.shared.conf.ts';

/** Fails fast with a clear message instead of a long Appium timeout when no device is running. */
function assertDeviceConnected(): void {
  let output: string;
  try {
    output = execFileSync('adb', ['devices'], { encoding: 'utf8' });
  } catch {
    throw new Error('adb not found. Install Android Studio and open a new terminal.');
  }
  const devices = output
    .split('\n')
    .slice(1)
    .filter((line) => line.trim().endsWith('\tdevice'));
  if (devices.length === 0) {
    throw new Error('No Android device or emulator is running. Start one: npm run mobile:emulator');
  }
}

interface AndroidApp {
  /** Absolute path of the .apk. */
  path: string;
  capabilities?: Record<string, string | number | boolean>;
  /** Makes sure the app can be tested. Runs once, before any session. */
  prepare: () => Promise<void>;
}

export const androidConfig = (suite: Suite, app: AndroidApp): WebdriverIO.Config => ({
  ...sharedConfig(suite),
  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:app': app.path,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 120,
      ...(process.env.ANDROID_SERIAL ? { 'appium:udid': process.env.ANDROID_SERIAL } : {}),
      ...app.capabilities,
    },
  ],
  onPrepare: async () => {
    assertDeviceConnected();
    await app.prepare();
  },
});
