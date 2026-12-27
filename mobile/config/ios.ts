// iOS: XCUITest driver on a simulator. macOS with Xcode only. The driver starts the simulator
// itself. Pick another one by name or UDID: IOS_SIMULATOR="iPhone Air" npm run test:ios
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { sharedConfig, type Suite } from './wdio.shared.conf.ts';

// The first run compiles WebDriverAgent (the helper app that taps and reads the screen) with
// Xcode, which takes minutes. Later runs reuse the build and start in seconds.
const FIRST_BUILD_TIMEOUT = 600_000;

// A shared macOS runner can stall: single commands that take 1-2 s on a laptop took over 20 s there,
// and all of them succeeded in the end. A missing element still fails after its own 10 s wait.
const TEST_TIMEOUT = 300_000;

// The iOS version CI tests on. Raise it together with the runner image of the mobile-ios job.
const TESTED_IOS = 'iOS-26-';

/**
 * CI sets WDA_BUILD_DIR and caches the WebDriverAgent build in it: a build found there is used as
 * it is, without compiling. Unset, Xcode keeps the build in its own folder and updates it.
 */
function webDriverAgentBuild(): Record<string, string | boolean> {
  const dir = process.env.WDA_BUILD_DIR;
  if (!dir) return {};
  const runner = 'Build/Products/Debug-iphonesimulator/WebDriverAgentRunner-Runner.app';
  return {
    'appium:derivedDataPath': dir,
    'appium:usePrebuiltWDA': existsSync(join(dir, runner)),
  };
}

interface Simulator {
  name: string;
  udid: string;
}

/**
 * The simulator with this name or UDID, or a clear message instead of a timeout. A name can exist
 * on several iOS versions: the tested one wins, so a laptop runs what CI runs, then the newest.
 */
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
    .sort(
      (a, b) =>
        Number(b.includes(TESTED_IOS)) - Number(a.includes(TESTED_IOS)) ||
        b.localeCompare(a, 'en', { numeric: true }),
    )
    .flatMap((runtime) => devices[runtime] ?? []);
  const found = simulators.find((simulator) => simulator.name === name || simulator.udid === name);
  if (!found) {
    const names = [...new Set(simulators.map((simulator) => simulator.name))].join(', ');
    throw new Error(`No simulator named "${name}". Set IOS_SIMULATOR to one of: ${names}`);
  }
  return found;
}

interface IosApp {
  /** Absolute path of the .app or of a .zip with it. */
  path: string;
  /** Used when IOS_SIMULATOR is not set. */
  simulator: string;
  capabilities?: Record<string, string | number | boolean>;
  /** Makes sure the app can be tested. Runs once, before any session. */
  prepare: () => Promise<void>;
}

export function iosConfig(suite: Suite, app: IosApp): WebdriverIO.Config {
  const shared = sharedConfig(suite);
  return {
    ...shared,
    connectionRetryTimeout: FIRST_BUILD_TIMEOUT,
    mochaOpts: { ...shared.mochaOpts, timeout: TEST_TIMEOUT },
    capabilities: [
      {
        platformName: 'iOS',
        'appium:automationName': 'XCUITest',
        'appium:udid': findSimulator(process.env.IOS_SIMULATOR ?? app.simulator).udid,
        'appium:app': app.path,
        'appium:wdaLaunchTimeout': FIRST_BUILD_TIMEOUT,
        ...webDriverAgentBuild(),
        // A CI machine can need minutes for the first start of a simulator.
        'appium:simulatorStartupTimeout': 300_000,
        // Nobody watches the simulator window in CI.
        'appium:isHeadless': Boolean(process.env.CI),
        'appium:newCommandTimeout': 120,
        ...app.capabilities,
      },
    ],
    onPrepare: app.prepare,
  };
}
