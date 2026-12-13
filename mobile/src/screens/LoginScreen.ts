// Login, reached from the menu or from checkout when nobody is signed in.
import type { Credentials } from '../data/users.ts';
import { a11y, resourceId } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  username: resourceId('nameET'),
  password: resourceId('passwordET'),
  submit: a11y('Tap to login with given credentials'),
  usernameError: resourceId('nameErrorTV'),
  passwordError: resourceId('passwordErrorTV'),
};

class LoginScreen extends BaseScreen {
  protected readonly trait = locators.username;

  /** Empty fields are left untouched, so validation of missing values can be tested. */
  async logInAs({ username, password }: Credentials): Promise<void> {
    if (username) await this.fill(locators.username, username);
    if (password) await this.fill(locators.password, password);
    await this.tap(locators.submit);
  }

  async usernameError(): Promise<string> {
    return this.textOf(locators.usernameError);
  }

  async passwordError(): Promise<string> {
    return this.textOf(locators.passwordError);
  }
}

export const loginScreen = new LoginScreen();
