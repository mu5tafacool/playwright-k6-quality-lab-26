import { expect, tag, test } from '@/fixtures/baseTest';
import { redact } from '@/utils/redact';

test.describe(
  'redact: what never reaches a log or report',
  { tag: [tag.framework, tag.security] },
  () => {
    for (const key of [
      'password',
      'token',
      'accessToken',
      'refresh_token',
      'x-api-key',
      'apiKey',
      'Authorization',
      'Set-Cookie',
      'clientSecret',
      'X-CSRF-Token',
      'sessionId',
      'private_key',
    ]) {
      test(`masks the value of "${key}"`, () => {
        expect(redact({ [key]: 'value-to-hide' })).toEqual({ [key]: '***' });
      });
    }

    test('keeps ordinary fields, so logs stay useful', () => {
      const rating = {
        id: 7,
        stars: 5,
        pizza_id: 3,
        username: 'k6_user',
        author: 'me',
        passed: true,
      };
      expect(redact(rating)).toEqual(rating);
    });

    test('masks nested objects and arrays', () => {
      expect(redact({ users: [{ name: 'a', password: 'p' }], meta: { token: 't' } })).toEqual({
        users: [{ name: 'a', password: '***' }],
        meta: { token: '***' },
      });
    });

    test('masks credentials inside header strings', () => {
      expect(redact('Authorization: Bearer abc.def-ghi')).toBe('Authorization: Bearer ***');
      expect(redact('Token f00ba4')).toBe('Token ***');
      expect(redact('Basic dXNlcjpwYXNz')).toBe('Basic ***');
    });
  },
);
