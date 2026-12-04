/**
 * Masks secrets before anything is logged or attached to a report.
 * Keys are matched case-insensitively; header values like "Token abc" are masked too.
 */
const SENSITIVE_KEYS =
  /^(password|token|authorization|cookie|set-cookie|csrf|secret|api[-_]?key)$/i;
const AUTH_HEADER_VALUE = /\b(token|bearer)\s+[A-Za-z0-9._-]+/gi;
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
        SENSITIVE_KEYS.test(key) ? MASK : redact(inner),
      ]),
    ) as T;
  }
  return value;
}
