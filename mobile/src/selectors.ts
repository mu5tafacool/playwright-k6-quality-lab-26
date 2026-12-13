// Locator builders. Screens use these instead of raw strings, so the locator strategy lives in one
// place: when iOS is added, only this file learns how to map a name to an iOS locator.
import { appEntry } from './app-files.ts';

const androidPackage = appEntry('android').packageName;

/** Accessibility id (content-desc on Android, accessibilityIdentifier on iOS). First choice. */
export const a11y = (label: string): string => `~${label}`;

/** Android resource id, for elements the app gives no accessibility id. */
export const resourceId = (name: string): string => `id=${androidPackage}:id/${name}`;

/** Every Android element whose resource id ends with the suffix, e.g. all "...ErrorTV" messages. */
export const resourceIdsEndingWith = (suffix: string): string =>
  `android=new UiSelector().resourceIdMatches(".*:id/.*${suffix}$")`;
