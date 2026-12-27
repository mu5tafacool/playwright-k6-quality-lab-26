// Locator builders. Screens use these instead of raw strings, so the locator strategy lives in one
// place. Where the two apps name an element differently, the screen uses byPlatform().
import { appEntry } from './app-files.ts';
import { byPlatform } from './platform.ts';

const androidPackage = appEntry('android').appId;

/** Accessibility id (content-desc on Android, accessibilityIdentifier on iOS). First choice. */
export const a11y = (label: string): string => `~${label}`;

/** Android resource id, for elements the app gives no accessibility id. */
export const resourceId = (name: string): string => `id=${androidPackage}:id/${name}`;

/** testID of a React Native app: a resource id without a package on Android, the accessibility id on iOS. */
export const testId = (id: string): string =>
  byPlatform({ android: `android=new UiSelector().resourceId("${id}")`, ios: a11y(id) });

/** iOS predicate, for elements the app gives no accessibility id. Runs natively, unlike XPath. */
export const iosPredicate = (predicate: string): string => `-ios predicate string:${predicate}`;

/** iOS button by name. The text inside a button often has the same name, so the type matters. */
export const iosButton = (name: string): string =>
  iosPredicate(`type == "XCUIElementTypeButton" AND name == "${name}"`);

/** iOS text field, by the example text it shows while empty; the app gives its fields no id. */
export const placeholder = (text: string): string => iosPredicate(`placeholderValue == "${text}"`);

/** iOS product name: a text without an id, found by the brand it starts with. */
export const iosProductName = iosPredicate(
  'type == "XCUIElementTypeStaticText" AND name BEGINSWITH "Sauce Labs"',
);

/** The scrollable area of the screen's content (the app's side menu has its own, ignored here). */
export const scrollableArea = (): string =>
  byPlatform({
    android:
      `android=new UiSelector().resourceId("${androidPackage}:id/fragment_container")` +
      '.childSelector(new UiSelector().scrollable(true))',
    ios: iosPredicate(
      'type IN {"XCUIElementTypeScrollView", "XCUIElementTypeCollectionView"} AND visible == 1',
    ),
  });
