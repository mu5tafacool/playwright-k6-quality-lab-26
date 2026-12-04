/**
 * Single source of truth for runtime configuration.
 * Values can be overridden with environment variables (see .env.example).
 *
 * TEST_ENV picks a timeout profile, so slow shared environments get a bigger budget
 * without anyone hard-coding timeouts in page objects or tests.
 */
type Profile = 'local' | 'ci' | 'remote';

const PROFILES: Record<Profile, { action: number; navigation: number; expect: number }> = {
  local: { action: 10_000, navigation: 15_000, expect: 5_000 },
  ci: { action: 15_000, navigation: 30_000, expect: 10_000 },
  remote: { action: 30_000, navigation: 60_000, expect: 15_000 },
};

const profile = (process.env.TEST_ENV as Profile) ?? (process.env.CI ? 'ci' : 'local');
if (!(profile in PROFILES)) {
  throw new Error(`Unknown TEST_ENV "${profile}". Use one of: ${Object.keys(PROFILES).join(', ')}`);
}

export const env = {
  profile,
  baseUrl: process.env.BASE_URL ?? 'http://localhost:3333',
  admin: {
    user: process.env.ADMIN_USER ?? 'admin',
    password: process.env.ADMIN_PASSWORD ?? 'admin',
  },
  timeouts: PROFILES[profile],
} as const;

/** Where role-based storageState files are written by the setup project. */
export const authFile = {
  user: '.auth/user.json',
  admin: '.auth/admin.json',
} as const;

export type Role = 'guest' | keyof typeof authFile;
