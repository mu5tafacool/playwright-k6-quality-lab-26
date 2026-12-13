// Android: UiAutomator2 driver on an emulator (or a device) that is already running.
// Pick a device with ANDROID_SERIAL (see `adb devices`); without it the first device is used.
import { execFileSync } from 'node:child_process';

import { browser } from '@wdio/globals';

import { appEntry, appPath, ensureApp } from '../src/app-files.ts';
import { sharedConfig } from './wdio.shared.conf.ts';

const appId = appEntry('android').packageName;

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

export const config: WebdriverIO.Config = {
  ...sharedConfig,
  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:app': appPath('android'),
      // The app opens with a splash screen, then the catalog; wait for any of its activities.
      'appium:appWaitActivity': 'com.saucelabs.mydemoapp.android.view.activities.*',
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 120,
      ...(process.env.ANDROID_SERIAL ? { 'appium:udid': process.env.ANDROID_SERIAL } : {}),
    },
  ],

  // Runs once before any session: checks the device and downloads the pinned app if missing.
  onPrepare: async () => {
    assertDeviceConnected();
    await ensureApp('android');
  },

  // Every test starts from a fresh app: no cart, no signed-in user left over from another test.
  beforeTest: async () => {
    await browser.execute('mobile: clearApp', { appId });
    await browser.execute('mobile: activateApp', { appId });
  },
};
