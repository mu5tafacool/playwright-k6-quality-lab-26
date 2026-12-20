// Locator builders. Screens use these instead of raw strings, so the locator strategy lives in one
// place. Where the two apps name an element differently, the screen uses byPlatform().
import { appEntry } from './app-files.ts';
import { byPlatform } from './platform.ts';

const androidPackage = appEntry('android').appId;

/** Accessibility id (content-desc on Android, accessibilityIdentifier on iOS). First choice. */
export const a11y = (label: string): string => `~${label}`;

/** Android resource id, for elements the app gives no accessibility id. */
export const resourceId = (name: string): string => `id=${androidPackage}:id/${name}`;

/** iOS predicate, for elements the app gives no accessibility id. Runs natively, unlike XPath. */
export const iosPredicate = (predicate: string): string => `-ios predicate string:${predicate}`;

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
