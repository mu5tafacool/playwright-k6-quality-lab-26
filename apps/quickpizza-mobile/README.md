# QuickPizza mobile

A small Expo (React Native) app for [QuickPizza](https://github.com/grafana/quickpizza), written
for this repo so the [Appium suite](../../mobile/README.md#quickpizza-app) can test an app whose code
we control. It talks to the same
local server as the web tests and holds no real accounts or data.

A user signs in, asks for a pizza recommendation and rates it with 1 to 5 stars, once per pizza.
Half of the users also see quick choices: the app's [A/B test](../../docs/ab-test.md).

## Requirements

- Node 26, and QuickPizza running (`npm run app:up` at the repo root)
- Android: Android Studio with an emulator, JDK 17 (`brew install openjdk@17`)
- iOS: Xcode with a simulator, CocoaPods (`brew install cocoapods`)

The first Android build also downloads the NDK, CMake and build-tools (about 1 GB).

## Build and run

This app has its own `package-lock.json` and is not an npm workspace, so the other suites never
install React Native. Run these in `apps/quickpizza-mobile`:

| Command                  | Result                                         |
| ------------------------ | ---------------------------------------------- |
| `npm ci`                 | Installs the app's packages                    |
| `npm run build:android`  | `build/QuickPizza.apk` for the emulator        |
| `npm run build:ios`      | `build/QuickPizza.app` for the simulator       |
| `npm run typecheck`      | TypeScript check                               |
| `npm run check:versions` | Checks that package versions fit this Expo SDK |

Install a build on the running device:

```bash
adb install -r build/QuickPizza.apk
xcrun simctl install booted build/QuickPizza.app
```

Builds are release builds with the JavaScript inside: no Metro server, the same app in every run.
Add `-- --clean` after changing `app.json` to generate the native project again.

## Structure

```text
src/
  api/         QuickPizza and A/B server requests; the only place that knows URLs and status codes
  experiment/  the user's variant in the A/B test, and its events
  components/  shared UI (Screen, Button, ErrorText, PizzaCard)
  screens/     LoginScreen; SignedIn holds HomeScreen and RatingScreen
  session/     signed-in user, saved in the iOS Keychain / Android Keystore
  config.ts    server address
  testIds.ts   every testID, used by the mobile tests
scripts/       release builds
```

## Good to know

- **Server address.** The Android emulator uses `http://10.0.2.2:3333`, the iOS simulator
  `http://localhost:3333`. Set `EXPO_PUBLIC_API_URL` when building to use another one.
  The A/B server is on port 3334 of the same computer (`EXPO_PUBLIC_AB_URL`); the app works without it.
- **The app checks who it is signed in as.** QuickPizza accepts a token it does not know (for
  example after a server restart) and treats it as its default user, so ratings would go to
  someone else. On start the app asks who the token belongs to and signs out if it is not the
  saved user. Without a connection the session stays.
- **Plain HTTP on Android** is allowed on purpose (`app.json`): the only server is the local one.
  A real app would keep it off.
- **`android/` and `ios/` are not in git.** They are generated from `app.json`.
- **Updating Expo.** Its packages move together: `npx expo install expo@latest`, then
  `npx expo install --fix`.
