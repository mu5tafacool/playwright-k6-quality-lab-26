import { appEntry } from '../app-files.ts';
import { currentPlatform } from '../platform.ts';
import { catalogScreen } from '../screens/CatalogScreen.ts';
import type { AppUnderTest } from './app.ts';

export const sauceLabsApp: AppUnderTest = {
  appId: appEntry(currentPlatform).appId,
  firstScreen: catalogScreen,
};
