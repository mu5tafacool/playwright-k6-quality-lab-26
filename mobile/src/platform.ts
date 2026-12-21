// Which platform this run tests. Android is the default; config/use-ios.ts switches it to iOS.
// Screens ask here through byPlatform(), so specs never need an "if iOS".
import type { Platform } from './app-files.ts';

export const currentPlatform: Platform = process.env.MOBILE_PLATFORM === 'ios' ? 'ios' : 'android';

export const isIOS = currentPlatform === 'ios';

/** Picks the value for the platform under test: a locator, a product name, an argument. */
export const byPlatform = <T>(values: Record<Platform, T>): T => values[currentPlatform];
