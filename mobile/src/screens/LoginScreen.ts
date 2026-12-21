// Login, reached from the menu or from checkout when nobody is signed in.
import { validationAlert } from '../components/ValidationAlert.ts';
import { users, type Credentials } from '../data/users.ts';
import { byPlatform, isIOS } from '../platform.ts';
import { a11y, iosButton, iosPredicate, resourceId } from '../selectors.ts';
import { BaseScreen } from './BaseScreen.ts';

const locators = {
  username: byPlatform({
    android: resourceId('nameET'),
    ios: iosPredicate('type == "XCUIElementTypeTextField"'),
  }),
  password: byPlatform({
    android: resourceId('passwordET'),
    ios: iosPredicate('type == "XCUIElementTypeSecureTextField"'),
  }),
  submit: byPlatform({
    android: a11y('Tap to login with given credentials'),
    ios: iosButton('Login'),
  }),
  usernameError: resourceId('nameErrorTV'),
  passwordError: resourceId('passwordErrorTV'),
};

class LoginScreen extends BaseScreen {
  protected readonly trait = byPlatform({
    android: locators.username,
    ios: locators.submit,
  });

  /**
   * On iOS a listed demo account is picked from the list on the screen: typing a password there
   * makes iOS offer to save it, and that dialog covers the app. Empty fields are left untouched, so
   * validation of missing values can be tested.
   */
  async logInAs(user: Credentials): Promise<void> {
    if (isIOS && Object.values<Credentials>(users).includes(user)) {
      await this.tap(iosButton(user.username));
    } else {
      if (user.username) await this.fill(locators.username, user.username);
      if (user.password) await this.fill(locators.password, user.password);
    }
    await this.tap(locators.submit);
  }

  async usernameError(): Promise<string> {
    return isIOS ? validationAlert.readAndClose() : this.textOf(locators.usernameError);
  }

  async passwordError(): Promise<string> {
    return isIOS ? validationAlert.readAndClose() : this.textOf(locators.passwordError);
  }
}

export const loginScreen = new LoginScreen();
