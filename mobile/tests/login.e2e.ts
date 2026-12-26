import { expect } from '@wdio/globals';

import { missingLoginField, users } from '@mobile/data/users.ts';
import { isSignedIn, logInFromMenu } from '@mobile/flows/shopping.ts';
import { knownIssue } from '@mobile/known-issue.ts';
import { catalogScreen } from '@mobile/screens/CatalogScreen.ts';
import { loginScreen } from '@mobile/screens/LoginScreen.ts';
import { tag, tagged } from '@mobile/tags.ts';

describe(tagged('Login', tag.auth, tag.login), () => {
  it(tagged('signs in a standard user', tag.smoke), async () => {
    await logInFromMenu(users.standard);

    await catalogScreen.waitUntilShown();
    expect(await isSignedIn()).toBe(true);
  });

  knownIssue(
    'keeps a locked-out user on the login screen with a reason',
    { issue: 50, bug: 'the iOS app has no lockout', on: 'ios', tags: [tag.security] },
    async () => {
      await logInFromMenu(users.lockedOut);

      // The catalog opens after a login. Seeing the login screen proves nothing: a slow app still
      // shows it while it signs the user in.
      expect(await catalogScreen.appears()).toBe(false);
      expect(await loginScreen.passwordError()).toBe('Sorry this user has been locked out.');
    },
  );

  const missingValues = [
    {
      field: 'username',
      credentials: { username: '', password: users.standard.password },
      message: missingLoginField.username,
      error: () => loginScreen.usernameError(),
    },
    {
      field: 'password',
      credentials: { username: users.standard.username, password: '' },
      message: missingLoginField.password,
      error: () => loginScreen.passwordError(),
    },
  ];

  for (const { field, credentials, message, error } of missingValues) {
    it(tagged(`asks for the ${field} when it is empty`, tag.validation), async () => {
      await logInFromMenu(credentials);

      expect(await error()).toBe(message);
    });
  }

  knownIssue(
    'rejects a wrong password',
    { issue: 28, bug: 'the app signs in with any password', tags: [tag.security] },
    async () => {
      await logInFromMenu({ username: users.standard.username, password: 'wrong-password' });

      expect(await catalogScreen.appears()).toBe(false);
    },
  );
});
