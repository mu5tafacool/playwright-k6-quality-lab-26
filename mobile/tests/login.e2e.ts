import { expect } from '@wdio/globals';

import { appHeader } from '@mobile/components/AppHeader.ts';
import { users } from '@mobile/data/users.ts';
import { logInFromMenu } from '@mobile/flows/shopping.ts';
import { knownIssue } from '@mobile/known-issue.ts';
import { catalogScreen } from '@mobile/screens/CatalogScreen.ts';
import { loginScreen } from '@mobile/screens/LoginScreen.ts';
import { menuScreen } from '@mobile/screens/MenuScreen.ts';

describe('Login', () => {
  it('signs in a standard user and offers "Log Out" in the menu', async () => {
    await logInFromMenu(users.standard);

    await catalogScreen.waitUntilShown();
    await appHeader.openMenu();
    expect(await menuScreen.showsLogOut()).toBe(true);
  });

  it('keeps a locked-out user on the login screen with a reason', async () => {
    await logInFromMenu(users.lockedOut);

    expect(await loginScreen.passwordError()).toBe('Sorry this user has been locked out.');
    expect(await loginScreen.isShown()).toBe(true);
  });

  const missingValues = [
    {
      field: 'username',
      credentials: { username: '', password: users.standard.password },
      message: 'Username is required',
      error: () => loginScreen.usernameError(),
    },
    {
      field: 'password',
      credentials: { username: users.standard.username, password: '' },
      message: 'Enter Password',
      error: () => loginScreen.passwordError(),
    },
  ];

  for (const { field, credentials, message, error } of missingValues) {
    it(`asks for the ${field} when it is empty`, async () => {
      await logInFromMenu(credentials);

      expect(await error()).toBe(message);
    });
  }

  knownIssue('rejects a wrong password', 'the app signs in with any password', async () => {
    await logInFromMenu({ username: users.standard.username, password: 'wrong-password' });

    expect(await loginScreen.isShown()).toBe(true);
  });
});
