// Android: UiAutomator2 driver on an emulator (or a device) that is already running.
// Pick a device with ANDROID_SERIAL (see `adb devices`); without it the first device is used.
import { appPath, ensureApp } from '../src/app-files.ts';
import { sharedConfig } from './wdio.shared.conf.ts';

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
  // Runs once before any session: downloads the pinned app if it is missing.
  onPrepare: async () => {
    await ensureApp('android');
  },
};
