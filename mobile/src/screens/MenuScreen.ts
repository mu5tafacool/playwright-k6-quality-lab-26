// The side menu (Android) or the More tab (iOS). Only the items the suite uses are modelled.
import { byPlatform } from '../platform.ts';
import { a11y, scrollableArea } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  menu: byPlatform({ android: a11y('Recycler view for menu'), ios: a11y('Webview-menu-item') }),
  logIn: byPlatform({ android: a11y('Login Menu Item'), ios: a11y('Login Button') }),
  logOut: a11y('Logout Menu Item'),
};

class MenuScreen extends BaseScreen {
  protected readonly trait = locators.menu;
  protected override get scrollArea(): string {
    return byPlatform({ android: locators.menu, ios: scrollableArea() });
  }

  async openLogin(): Promise<void> {
    await this.tap(locators.logIn);
  }

  /** Android only: the menu offers "Log Out" instead of "Log In" once a user is signed in. */
  async showsLogOut(): Promise<boolean> {
    return this.isPresent(locators.logOut);
  }
}

export const menuScreen = new MenuScreen();
