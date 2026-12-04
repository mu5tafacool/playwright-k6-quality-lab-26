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

/**
 * A token with the right shape (16 alphanumeric characters) that was never issued.
 * Used to check how the API treats well-formed but unknown credentials.
 */
export function buildUnknownToken(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(randomBytes(16), (b) => alphabet[b % alphabet.length]).join('');
}
