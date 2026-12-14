# Mobile tests (Appium + WebdriverIO)

Native Android tests for the [Sauce Labs My Demo App](https://github.com/saucelabs/my-demo-app-android),
an open-source demo shop made for test automation practice. The suite uses **Appium**
(UiAutomator2 driver) through **WebdriverIO** with Mocha, in TypeScript.

It follows the same design as the Playwright suite in the repo root: specs describe behaviour,
screen objects hold the locators, and lint enforces the layers.

## What it covers

| Spec              | Behaviour                                                                   |
| ----------------- | --------------------------------------------------------------------------- |
| `catalog.e2e.ts`  | Catalog lists products; product page shows the same name and price          |
| `cart.e2e.ts`     | Quantity and total price in the cart; empty state after removing an item    |
| `login.e2e.ts`    | Standard and locked-out users; required-field errors (data-driven)          |
| `checkout.e2e.ts` | Address validation; full order: review matches input, cart is emptied after |
| Known issues (3)  | App bugs kept as tests with `knownIssue()` (see below)                      |

## Setup (once)

1. Install [Android Studio](https://developer.android.com/studio). In its Device Manager create
   one virtual device (any recent Pixel with a Google APIs image).
2. Make `adb` and `emulator` available in the terminal (`ANDROID_HOME` and `PATH`):

   ```bash
   export ANDROID_HOME="$HOME/Library/Android/sdk"
   export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
   ```

3. From the repo root: `npm ci`. This installs Appium, the UiAutomator2 driver and WebdriverIO
   into the project. Nothing is installed globally.

## Run

From the repo root:

```bash
npm run mobile:emulator   # starts the first virtual device (keep this terminal open)
npm run mobile:devices    # check: the emulator is listed as "device"
npm run test:mobile       # downloads the app if needed, starts Appium, runs all specs
```

| Command                       | What it does                                                  |
| ----------------------------- | ------------------------------------------------------------- |
| `npm run mobile:emulator`     | Starts the first Android virtual device, without saving state |
| `npm run mobile:devices`      | Lists running devices and emulators (`adb devices`)           |
| `npm run mobile:fetch-app`    | Downloads the pinned app and checks its SHA-256               |
| `npm run test:mobile`         | Runs the Android suite                                        |
| `npm run typecheck -w mobile` | Type check of the mobile workspace                            |

Select tests with the repo's `qa` command (see the root README, "Running tests"):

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
- Tags are written with `tagged()` and `tag.x` only; lint rejects a raw `'@smoke'` string.
- Appium and WebdriverIO logs go to `mobile/reports/logs/`.
- A failed test saves a screenshot (`.png`) and the UI tree the locators ran against (`.xml`)
  to `mobile/reports/failures/`. Open the XML to see which ids and texts were on screen.
- Every run ends with `mobile/reports/summary.md`: one row per test, ⚠️ for a known app bug.
- If no device is running, the run stops at once with a message instead of a long timeout.

## Architecture

```text
tests/*.e2e.ts          behaviour only: no locators, no driver calls
  ↓
src/flows/              goals across screens (add to cart, log in from the menu)
src/screens/            one class per screen, on top of BaseScreen
src/components/         parts shown on many screens (AppHeader: menu, cart badge)
  ↓
src/selectors.ts        the only place that builds locator strings
src/data/               users, address, card, products
src/app-files.ts        app version, download and checksum
config/                 wdio.shared.conf.ts + wdio.android.conf.ts
```

- **Fresh app per test.** `beforeTest` clears the app data and opens it again, so no cart or
  signed-in user leaks from one test into the next. Tests can run in any order.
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

1. **Accessibility id** (`a11y('Login button')` → `~Login button`): content-desc on Android,
   accessibilityIdentifier on iOS. Stable and also helps screen-reader users.
2. **Resource id** (`resourceId('cartTV')`): when the app gives no accessibility id.
3. **Text**: only when there is nothing else.

Never XPath and never positions on the screen. Screens build locators only through
`src/selectors.ts`, so a change of strategy (or iOS) touches one file.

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
- once the app is fixed the test fails with "Known issue no longer reproduces", so the marker is
  removed and the test becomes a normal check.

Every `knownIssue()` names its GitHub issue and gets the `@known_issue` tag, so
`--skip-tag known_issue` leaves them out. The issues were checked against the app's source code,
not only against the tests:

| Test                                           | What the app does                      | Kind                                                                    | Issue                                                                        |
| ---------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `names the field in the missing country error` | Message stops at "Please provide your" | Bug: the text is cut off in the app's layout file                       | [#27](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/27) |
| `rejects a wrong password`                     | Any password signs in an existing user | Demo limitation: the app never checks passwords; critical in a real app | [#28](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/28) |
| `masks the card number on the review screen`   | The full card number is shown          | Security gap: PCI DSS allows at most the last 4 digits                  | [#29](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/29) |

## Rules enforced by lint

| Rule                                                      | Enforced by                      |
| --------------------------------------------------------- | -------------------------------- |
| Specs never call `$` / `$$`; locators live in screens     | ESLint (`no-restricted-syntax`)  |
| Specs never import `$`, `$$`, `browser`, `driver`         | ESLint (`no-restricted-imports`) |
| No `.only` / `.skip`; app bugs use `knownIssue()`         | ESLint (`no-restricted-syntax`)  |
| Specs import framework code with `@mobile/`, not `../src` | ESLint (`no-restricted-imports`) |
| `src/` never imports from `tests/`                        | ESLint (`no-restricted-imports`) |
| Mobile types are checked when `mobile/` files change      | husky pre-commit hook            |

## CI

The `mobile` job runs on pull requests that change `mobile/`, `tags.json`, the lockfile or the
workflow, on every push to `main` and every night: Ubuntu with KVM, an Android 14 (API 34) emulator
from [android-emulator-runner](https://github.com/ReactiveCircus/android-emulator-runner),
animations off. The emulator snapshot and the app file are cached, so only the first run is slow.
The run summary is added to the job page. Logs, plus the screenshot and UI tree of every failed
test, are uploaded as the `mobile-reports` artifact.

## Updating

- **New app version:** change `version`, `file`, `url` and `sha256` in `app.config.json` (the
  SHA-256 is shown on the GitHub release page), run `npm run mobile:fetch-app`, then the suite.
  The CI cache key is the hash of this file, so CI downloads the new app by itself.
- **Appium, driver, WebdriverIO:** Dependabot groups them (`appium`, `webdriverio`) into one PR
  each, so related packages move together and a failing update is one revert.
- **iOS (planned):** add the app to `app.config.json`, a `wdio.ios.conf.ts` with the XCUITest
  driver, and the iOS branch in `selectors.ts`. Screens and specs stay the same as long as the
  app uses the same accessibility ids.
