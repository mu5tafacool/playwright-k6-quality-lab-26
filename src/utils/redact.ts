/**
 * Masks secrets before anything is logged or attached to a report.
 * A key is sensitive when its name contains a secret word in any spelling: `accessToken`,
 * `x-api-key`, `refresh_token`, `Set-Cookie`, `clientSecret`. Header values like
 * "Token abc", "Bearer abc" or "Basic abc" are masked too.
 */
const SECRET_WORDS =
  /password|passwd|passphrase|token|authorization|^auth$|cookie|csrf|xsrf|secret|apikey|privatekey|session|credential/;
const isSensitiveKey = (key: string): boolean =>
  SECRET_WORDS.test(key.toLowerCase().replace(/[-_\s]/g, ''));
const AUTH_HEADER_VALUE = /\b(token|bearer|basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const MASK = '***';

export function redact<T>(value: T): T {
  if (typeof value === 'string') {
    return value.replace(AUTH_HEADER_VALUE, (_m, scheme: string) => `${scheme} ${MASK}`) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item)) as T;
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        isSensitiveKey(key) ? MASK : redact(inner),
      ]),
    ) as T;
  }
  return value;
}
