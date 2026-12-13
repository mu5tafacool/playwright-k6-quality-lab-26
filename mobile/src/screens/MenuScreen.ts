// The side menu (drawer). Only the items the suite uses are modelled.
import { a11y } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  menu: a11y('Recycler view for menu'),
  logIn: a11y('Login Menu Item'),
  logOut: a11y('Logout Menu Item'),
};

class MenuScreen extends BaseScreen {
  protected readonly trait = locators.menu;
  protected override readonly scrollArea = locators.menu;

  async openLogin(): Promise<void> {
    await this.tap(locators.logIn);
  }

  /** The menu offers "Log Out" instead of "Log In" once a user is signed in. */
  async showsLogOut(): Promise<boolean> {
    return this.isPresent(locators.logOut);
  }
}

export const menuScreen = new MenuScreen();
