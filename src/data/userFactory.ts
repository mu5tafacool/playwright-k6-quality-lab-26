import { randomBytes } from 'node:crypto';
import type { Credentials } from '../api/types';

/**
 * Builds a unique user per call so parallel tests never share data.
 * QuickPizza usernames are limited to 32 characters.
 */
export function buildUser(overrides: Partial<Credentials> = {}): Credentials {
  const suffix = randomBytes(4).toString('hex');
  return {
    username: `qa_${Date.now().toString(36)}_${suffix}`,
    password: `pw_${randomBytes(6).toString('hex')}`,
    ...overrides,
  };
}
