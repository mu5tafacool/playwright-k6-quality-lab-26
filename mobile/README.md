# Mobile tests (Appium + WebdriverIO)

Native Android and iOS tests for the Sauce Labs My Demo App
([Android](https://github.com/saucelabs/my-demo-app-android),
[iOS](https://github.com/saucelabs/my-demo-app-ios)), an open-source demo shop made for test
automation practice. The suite uses **Appium** (UiAutomator2 and XCUITest drivers) through
**WebdriverIO** with Mocha, in TypeScript. Both platforms run the same specs.

A second, smaller suite tests [our own QuickPizza app](../apps/quickpizza-mobile/README.md) with the
same framework: see [QuickPizza app](#quickpizza-app).

It follows the same design as the Playwright suite in the repo root: specs describe behaviour,
screen objects hold the locators, and lint enforces the layers.

## What it covers

| Spec              | Behaviour                                                                 |
| ----------------- | ------------------------------------------------------------------------- |
| `catalog.e2e.ts`  | Catalog lists products; product page shows the same name and price        |
| `cart.e2e.ts`     | Quantity and total price in the cart; empty state after removing an item  |
| `login.e2e.ts`    | Standard and locked-out users; required-field errors (data-driven)        |
| `checkout.e2e.ts` | Address validation; full order: review matches input; cart after an order |
| Known issues (5)  | App bugs kept as tests with `knownIssue()` (see below)                    |

## Setup (once)

### Android

1. Install [Android Studio](https://developer.android.com/studio). In its Device Manager create
   one virtual device (any recent Pixel with a Google APIs image).
2. Make `adb` and `emulator` available in the terminal (`ANDROID_HOME` and `PATH`):

   ```bash
   export ANDROID_HOME="$HOME/Library/Android/sdk"
   export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
   ```

3. From the repo root: `npm ci`. This installs Appium, its drivers and WebdriverIO into the
   project. Nothing is installed globally.

### iOS

macOS only. Install Xcode with an iOS simulator, then run `npm ci` from the repo root. The first
iOS run compiles WebDriverAgent, the helper app that taps and reads the screen, and takes a few
minutes. Later runs reuse it.

## Run

From the repo root:

```bash
npm run mobile:emulator   # starts the first virtual device (keep this terminal open)
npm run mobile:devices    # check: the emulator is listed as "device"
npm run test:mobile       # Android: downloads the app if needed, starts Appium, runs all specs
npm run test:ios          # iOS: the same, and starts the simulator itself
```

| Command                       | What it does                                                              |
| ----------------------------- | ------------------------------------------------------------------------- |
| `npm run mobile:emulator`     | Starts the first Android virtual device, without saving state             |
| `npm run mobile:devices`      | Lists running devices and emulators (`adb devices`)                       |
| `npm run mobile:fetch-app`    | Downloads the pinned Android app and checks its SHA-256; `-- ios` for iOS |
| `npm run test:mobile`         | Runs the Android suite                                                    |
| `npm run test:ios`            | Runs the iOS suite on a simulator                                         |
| `npm run typecheck -w mobile` | Type check of the mobile workspace                                        |

Select Android tests with the repo's `qa` command (see the root README, "Running tests"):

| Goal                               | Command                                                     |
| ---------------------------------- | ----------------------------------------------------------- |
| One spec, by part of its name      | `npm run qa -- mobile --file cart`                          |
| Smoke tests only                   | `npm run qa -- mobile --tag smoke`                          |
| One scenario, without the app bugs | `npm run qa -- mobile --tag payment --skip-tag known_issue` |
| Tests whose name contains a text   | `npm run qa -- mobile --grep "locked-out"`                  |
| Flaky check                        | `npm run qa -- mobile --file login --repeat 5`              |

- Tags sit at the end of each title (`Cart @cart`, `adds a product ... @smoke`), built with
  `tagged()` from `src/tags.ts` and the shared `tags.json`; `--tag` becomes `--mochaOpts.grep`.
- With more than one device, choose one: `ANDROID_SERIAL=emulator-5554 npm run test:mobile`.
- iOS uses the iPad mini simulator, because the app cannot close the iPhone keyboard
  ([#51](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/51)). Specs that
  type nothing also run on an iPhone: `IOS_SIMULATOR="iPhone 17" npm run test:ios -- --spec cart`.
  With several iOS versions installed, iOS 26 is used, the version CI tests on; to run on another
  one, set `IOS_SIMULATOR` to the simulator's UDID (`xcrun simctl list devices`).
  Filters go to WebdriverIO directly:
  `npm run test:ios -- --spec catalog --mochaOpts.grep @smoke`.
- Tags are written with `tagged()` and `tag.x` only; lint rejects a raw `'@smoke'` string.
- Appium and WebdriverIO logs go to `mobile/reports/logs/`.
- A failed test saves a screenshot (`.png`) and the UI tree the locators ran against (`.xml`)
  to `mobile/reports/failures/`. Open the XML to see which ids and texts were on screen.
- Every run ends with `mobile/reports/summary.md`: one row per test, ⚠️ for a known app bug.
- If no Android device is running, the run stops at once with a message instead of a long timeout.

## QuickPizza app

Tests for the app in [`apps/quickpizza-mobile`](../apps/quickpizza-mobile/README.md), whose code we
control. CI builds the app and runs them on Android; on iOS they run locally.

| Spec                    | Behaviour                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `login.e2e.ts`          | Sign in, wrong password, empty fields, sign out; the session survives a restart      |
| `recommendation.e2e.ts` | A recommended pizza shows all its details                                            |
| `rating.e2e.ts`         | The server saves the stars for the right pizza and user; no stars chosen; going back |
| `experiment.e2e.ts`     | The [A/B test](../docs/ab-test.md): right variant, right events, safe when it fails  |

Once, and again after every change of the app, build it in `apps/quickpizza-mobile`:
`npm ci`, then `npm run build:android` or `npm run build:ios`. Then, from the repo root:

```bash
npm run app:up                    # QuickPizza on http://localhost:3333
npm run test:quickpizza:android   # with an emulator running
npm run test:quickpizza:ios       # starts the iPhone 17 Pro simulator itself
```

For another iPhone, name it: `IOS_SIMULATOR="iPhone 18 Pro" npm run test:quickpizza:ios`.

On Android `npm run qa -- app --tag smoke` takes the same options as the other suites. On iOS filters
go to WebdriverIO: `npm run test:quickpizza:ios -- --spec rating --mochaOpts.grep @smoke`.
Results are in `mobile/reports/quickpizza/`.

- **Setup and checks over the API.** Each test creates its own user, and after a rating it asks the
  server what was saved: a thank-you message alone does not prove that.
- **A/B server.** The run starts its own (`tools/ab-server`, port 3334). Users are in group A unless
  a test asks for B, so every run of a test sees the same home screen.
- **One list of ids.** Screens use the app's own `testIds.ts`, so an id that the app renames is a
  compile error here, not a failed run.
- **Always the newest build.** Appium keeps an installed Android app of the same version, so a rebuilt
  app would not be tested. `enforceAppInstall` installs it for every session.
- **iOS Keychain.** The session is stored there and outlives the app's data, so a fresh app also
  clears the Keychain. Password AutoFill is off, because its "Save Password?" sheet covers the app.
- **Slower typing on iOS.** At the default speed a character was lost in 9 of 72 tries while the
  keyboard opened; at 20 keys per second in 0 of 72.

## How a run works

```mermaid
flowchart LR
  T[Test] --> W[WebdriverIO] -->|HTTP| A[Appium server] --> D[Driver<br/>UiAutomator2 or XCUITest] --> P[App on the emulator<br/>or simulator]
```

1. **Before the tests:** check the device and the app file, start Appium, open a session.
2. **Every test:** clear the app data, open the app, run the test.
3. **After the tests:** save evidence of failures, write `reports/summary.md`, stop Appium.

| It fails at          | Look at                                                          |
| -------------------- | ---------------------------------------------------------------- |
| Device or app check  | The message in the terminal (`onPrepare` in the platform config) |
| Opening the session  | `mobile/reports/logs/`, then the capabilities in that config     |
| Before the test body | The app did not start in two tries: the failure's screenshot     |
| Inside a test        | Screenshot and UI tree in `mobile/reports/failures/`             |

## Architecture

```text
tests/*.e2e.ts          behaviour only: no locators, no driver calls
  ↓
src/flows/              goals across screens (start a fresh app, add to cart, log in)
src/screens/            one class per screen, on top of BaseScreen
src/components/         parts shown on many screens (AppHeader: menu, cart badge)
  ↓
src/selectors.ts        the only place that builds locator strings
src/platform.ts         byPlatform(): picks the Android or iOS value
src/data/               users, address, card, products
src/app-files.ts        Sauce Labs app: version, download and checksum
src/quickpizza/         our own app: its screens, flows and API client
config/                 wdio.shared.conf.ts → android.ts / ios.ts → a wdio.*.conf.ts per app and
                        platform; mocha-hooks.ts (fresh app)
```

- **Fresh app per test.** `config/mocha-hooks.ts` clears the app data and opens it again, so no cart
  or signed-in user leaks from one test into the next. Tests can run in any order. A failed start
  is tried once more, with a line in the log; a second failure turns the test red. It is a Mocha
  hook because WebdriverIO only logs an error in its own `beforeTest` and runs the test anyway.
- **One spec, two apps.** The Android and iOS apps are separate projects with different ids. A
  screen lists both with `byPlatform({ android, ios })`, so specs hold no platform checks.
- **Any screen size.** A screen's `trait` (the element that proves it is shown) sits at its top.
  Taps, typing and reads scroll to their element first when it is off screen, with short swipes
  inside the app's scroll area (a long swipe from the bottom edge is Android's "go home" gesture).
  CI runs on a small 320x640 emulator, so this is checked on every pull request.
- **Pinned app.** `app.config.json` holds the app version, download URL and SHA-256. The file is
  downloaded once to `mobile/apps/` (not in git) and refused if the checksum does not match.
- **One Appium per run.** `@wdio/appium-service` starts and stops the local Appium server from
  `node_modules`, so the Appium version comes from the lockfile, like every other tool.

## Locators

Priority, the same idea as in Playwright:

1. **testID** (`testId(testIds.login.submit)`) in our own app: made for tests, the same id on both
   platforms.
2. **Accessibility id** (`a11y('Login button')` → `~Login button`): content-desc on Android,
   accessibilityIdentifier on iOS. Stable and also helps screen-reader users.
3. **Resource id** (`resourceId('cartTV')`) on Android, **predicate** (`iosPredicate(...)`) on iOS:
   when the app gives no accessibility id.
4. **Text**: only when there is nothing else.

Never XPath and never positions on the screen. Screens build locators only through
`src/selectors.ts`, so a change of strategy touches one file.

How to find a locator:

- **Appium Inspector**: connect to the running session and click an element to see its
  accessibility id and resource id.
- **Page source**: `await driver.getPageSource()` in a temporary spec prints the screen as XML.
- **Without Appium**: `adb shell uiautomator dump /sdcard/ui.xml && adb pull /sdcard/ui.xml`.

### Web vs native

The Playwright `mobile-web` project tests a **website** in a phone-sized browser; its page objects
use DOM locators. This suite tests a **native app**; its screens use accessibility ids and
resource ids. Both share the same rules (layers, locator priority, lint), not the same locators.
A shared contract with developers (test ids on the web, accessibility ids in the app) keeps both
stable.

## Known issues

App bugs found by the suite stay as tests, marked with `knownIssue()`. It is the Mocha twin of
`test.fail()` (Playwright) and `xfail(strict=True)` (pytest):

- the test passes while the bug still makes its assertion fail;
- any other error (crash, missing element) still fails the test;
- a bug that only one app has names it (`on: 'ios'`); the other platform runs a normal test;
- once the app is fixed the test fails with "Known issue no longer reproduces", so the marker is
  removed and the test becomes a normal check.

Every `knownIssue()` names its GitHub issue and gets the `@known_issue` tag, so
`--skip-tag known_issue` leaves them out. The issues were checked against the app's source code,
not only against the tests:

| Test                                                        | App     | What the app does                      | Kind                                                                    | Issue                                                                        |
| ----------------------------------------------------------- | ------- | -------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `names the field in the missing country error`              | Android | Message stops at "Please provide your" | Bug: the text is cut off in the app's layout file                       | [#27](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/27) |
| `rejects a wrong password`                                  | Both    | Any password signs in an existing user | Demo limitation: the app never checks passwords; critical in a real app | [#28](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/28) |
| `masks the card number on the review screen`                | Both    | The full card number is shown          | Security gap: PCI DSS allows at most the last 4 digits                  | [#29](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/29) |
| `empties the cart after an order`                           | iOS     | The ordered items stay in the cart     | Bug: a customer can order the same items twice                          | [#49](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/49) |
| `keeps a locked-out user on the login screen with a reason` | iOS     | The user Android locks out can sign in | Platform gap: the iOS app has no lockout at all                         | [#50](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/50) |

## Rules enforced by lint

| Rule                                                      | Enforced by                      |
| --------------------------------------------------------- | -------------------------------- |
| Specs never call `$` / `$$`; locators live in screens     | ESLint (`no-restricted-syntax`)  |
| Specs never import `$`, `$$`, `browser`, `driver`         | ESLint (`no-restricted-imports`) |
| No `.only` / `.skip`; app bugs use `knownIssue()`         | ESLint (`no-restricted-syntax`)  |
| Specs import framework code with `@mobile/`, not `../src` | ESLint (`no-restricted-imports`) |
| `src/` never imports from `tests/`                        | ESLint (`no-restricted-imports`) |
| Mobile types are checked when files the suite uses change | husky pre-commit hook            |

## CI

Two jobs run the Sauce Labs specs, one per platform; a third builds and tests our own app.

| Job                 | Runner            | Device                                                                                                                                 |
| ------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `mobile`            | Ubuntu with KVM   | Android 14 (API 34) emulator from [android-emulator-runner](https://github.com/ReactiveCircus/android-emulator-runner), animations off |
| `mobile-quickpizza` | Ubuntu with KVM   | The same emulator, with QuickPizza next to it                                                                                          |
| `mobile-ios`        | macOS 26 (pinned) | iPad mini simulator that comes with the runner's Xcode                                                                                 |

- **Android** (`ci.yml`) runs on pull requests that change `mobile/`, `tags.json`, the lockfile or the
  workflow, on every push to `main` and every night. The required check `ci-gate` needs it.
- **iOS** (`ios.yml`) runs when such a change lands on `main` and every night, and does not block a
  pull request: GitHub often has no free macOS runner and drops the job after 15 minutes. Such a run
  is red with a cancelled `mobile-ios` job; re-run it later. Before merging a mobile change, run
  `npm run test:ios` locally, or start the workflow on your branch (Actions > iOS > Run workflow).
  The nightly gets three chances a day to find a runner and stops after the first green run.
- **QuickPizza app** (`mobile-quickpizza` in `ci.yml`) also runs when the app, the A/B server or the test
  users change, and `ci-gate` needs it. It builds the app only when its files changed; otherwise it
  tests the cached APK. iOS stays local: GitHub's macOS runners have no Docker to run QuickPizza.

Both Android jobs start the emulator with one shared action (`.github/actions/android-emulator`).
The app files, the Android emulator snapshot and the compiled WebDriverAgent are cached.
Each job adds its run summary to the job page and uploads its logs, plus the screenshot and UI
tree of every failed test, as `mobile-reports`, `mobile-quickpizza-reports` or `mobile-ios-reports`.

## Updating

- **New app version:** change `version`, `file`, `url` and `sha256` in `app.config.json` (the
  SHA-256 is shown on the GitHub release page), run `npm run mobile:fetch-app`
  (`-- ios` for iOS), then the suite.
  The CI cache key is the hash of this file, so CI downloads the new app by itself.
- **Appium, driver, WebdriverIO:** Dependabot groups them (`appium`, `webdriverio`) into one PR
  each, so related packages move together and a failing update is one revert.
