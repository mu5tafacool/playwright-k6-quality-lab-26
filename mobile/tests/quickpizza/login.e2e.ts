import { expect } from '@wdio/globals';

import { registerUser } from '@mobile/quickpizza/api.ts';
import { reopenApp, signInAsNewUser } from '@mobile/quickpizza/flows.ts';
import { homeScreen } from '@mobile/quickpizza/screens/HomeScreen.ts';
import { loginScreen } from '@mobile/quickpizza/screens/LoginScreen.ts';
import { tag, tagged } from '@mobile/tags.ts';

describe(tagged('QuickPizza login', tag.auth, tag.login), () => {
  it(tagged('signs in a registered user and greets them by name', tag.smoke), async () => {
    const user = await registerUser();

    await loginScreen.signIn(user);

    await homeScreen.waitUntilShown();
    expect(await homeScreen.greeting()).toBe(`Hello, ${user.username}!`);
  });

  it(tagged('rejects a wrong password with a reason', tag.security), async () => {
    const user = await registerUser();

    await loginScreen.signIn({ ...user, password: 'wrong-password' });

    expect(await loginScreen.error()).toBe('Wrong username or password.');
  });

  const missingValues = [
    { field: 'username', credentials: { username: '', password: 'any-password' } },
    { field: 'password', credentials: { username: 'any-user', password: '' } },
  ];

  for (const { field, credentials } of missingValues) {
    it(tagged(`asks for both values when the ${field} is empty`, tag.validation), async () => {
      await loginScreen.signIn(credentials);

      expect(await loginScreen.error()).toBe('Enter your username and password.');
    });
  }

  it('keeps the user signed in after the app is closed and opened again', async () => {
    const user = await signInAsNewUser();

    await reopenApp();

    await homeScreen.waitUntilShown();
    expect(await homeScreen.greeting()).toBe(`Hello, ${user.username}!`);
  });

  it(tagged('stays signed out after a sign-out and a restart', tag.security), async () => {
    await signInAsNewUser();

    await homeScreen.signOut();
    await loginScreen.waitUntilShown();
    await reopenApp();

    expect(await loginScreen.appears()).toBe(true);
  });
});
