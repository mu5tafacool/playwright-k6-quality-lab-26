import type { QuickPizzaClient } from '@/api/QuickPizzaClient';
import { buildUnknownToken, buildUser } from '@/data/userFactory';
import { expect, tag, test } from '@/fixtures/baseTest';

test.describe('Users: registration', { tag: [tag.auth, tag.registration] }, () => {
  test(
    'a new user is created and the password is never echoed back',
    { tag: [tag.smoke, tag.security] },
    async ({ anonymousApi }) => {
      const user = buildUser();

      const { status, body } = await anonymousApi.register(user);

      expect(status).toBe(201);
      expect(body).toEqual({ id: expect.any(Number), username: user.username });
    },
  );

  test(
    'a username can only be registered once',
    { tag: [tag.validation] },
    async ({ anonymousApi, newUser }) => {
      const { status, body } = await anonymousApi.register(newUser);

      expect(status).toBe(400);
      expect(body.error).toBe('username already taken');
    },
  );

  test('an empty username is rejected', { tag: [tag.validation] }, async ({ anonymousApi }) => {
    const { status, body } = await anonymousApi.register({ username: '', password: 'secret' });

    expect(status).toBe(400);
    expect(body.error).toMatch(/username/i);
  });

  test(
    'a body that is not JSON is rejected with 400, not 500',
    { tag: [tag.validation] },
    async ({ request }) => {
      // Raw request on purpose: the typed client cannot send a broken body.
      const response = await request.post('/api/users', {
        data: '{"username": "half',
        headers: { 'Content-Type': 'application/json' },
      });

      expect(response.status()).toBe(400);
    },
  );
});

test.describe('Users: login and tokens', { tag: [tag.auth] }, () => {
  test(
    'a valid login returns a token that identifies the user',
    { tag: [tag.smoke, tag.login] },
    async ({ anonymousApi, newUser }) => {
      const login = await anonymousApi.login(newUser);
      expect(login.status).toBe(200);
      expect(login.body.token).toMatch(/^[A-Za-z0-9]{16}$/);

      const me = await anonymousApi.withToken(login.body.token).whoAmI();

      expect(me.status).toBe(200);
      expect(me.body.username).toBe(newUser.username);
    },
  );

  test(
    'wrong password and unknown user get the same answer',
    { tag: [tag.login, tag.security] },
    async ({ anonymousApi, newUser }) => {
      const wrongPassword = await anonymousApi.login({ ...newUser, password: 'not-the-password' });
      const unknownUser = await anonymousApi.login(buildUser());

      expect(wrongPassword.status).toBe(401);
      // Same status and message, so the API does not reveal which usernames exist.
      expect(unknownUser).toEqual(wrongPassword);
    },
  );

  const badSessions: [string, (api: QuickPizzaClient) => QuickPizzaClient][] = [
    ['no token', (api) => api],
    ['a malformed token', (api) => api.withToken('short')],
  ];

  for (const [label, asCaller] of badSessions) {
    test(
      `protected endpoints refuse ${label}`,
      { tag: [tag.tokens, tag.security] },
      async ({ anonymousApi }) => {
        const api = asCaller(anonymousApi);

        const [me, pizza, tools] = await Promise.all([
          api.whoAmI(),
          api.recommendPizza(),
          api.listTools(),
        ]);

        expect.soft(me.status, 'whoAmI').toBe(401);
        expect.soft(pizza.status, 'recommendPizza').toBe(401);
        expect.soft(tools.status, 'listTools').toBe(401);
      },
    );
  }

  test(
    'a well-formed unknown token falls back to the shared default user',
    { tag: [tag.tokens, tag.security] },
    async ({ anonymousApi }) => {
      // Documents current behaviour: QuickPizza treats any 16-character token as the demo user.
      // This is why the suite always checks identity after signing in.
      const { status, body } = await anonymousApi.withToken(buildUnknownToken()).whoAmI();

      expect(status).toBe(200);
      expect(body.username).toBe('default');
    },
  );
});
