import type { Credentials } from '../../../../src/api/types.ts';
import { testId } from '../../selectors.ts';
import { testIds } from '../testIds.ts';
import { QuickPizzaScreen } from './QuickPizzaScreen.ts';

const locators = {
  screen: testId(testIds.login.screen),
  username: testId(testIds.login.username),
  password: testId(testIds.login.password),
  submit: testId(testIds.login.submit),
  error: testId(testIds.login.error),
};

class LoginScreen extends QuickPizzaScreen {
  protected readonly trait = locators.screen;

  /** Leaves an empty value untouched, so missing input can be tested. */
  async signIn({ username, password }: Credentials): Promise<void> {
    if (username) await this.fill(locators.username, username);
    if (password) await this.fill(locators.password, password);
    await this.tap(locators.submit);
  }

  async error(): Promise<string> {
    return this.textOf(locators.error);
  }
}

export const loginScreen = new LoginScreen();
