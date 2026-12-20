// The app under test is pinned by version and SHA-256 in app.config.json and downloaded on demand.
// It is not committed to git, so every machine (and CI) tests the exact same build.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const platforms = ['android', 'ios'] as const;
export type Platform = (typeof platforms)[number];

interface AppEntry {
  name: string;
  version: string;
  /** Package name on Android, bundle id on iOS. */
  appId: string;
  file: string;
  url: string;
  sha256: string;
}

const mobileRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const appsDir = join(mobileRoot, 'apps');

const sha256 = (data: Uint8Array): string => createHash('sha256').update(data).digest('hex');

export function appEntry(platform: Platform): AppEntry {
  const config = JSON.parse(readFileSync(join(mobileRoot, 'app.config.json'), 'utf8')) as Record<
    string,
    AppEntry | undefined
  >;
  const app = config[platform];
  if (!app) throw new Error(`No app for "${platform}" in app.config.json`);
  return app;
}

export const appPath = (platform: Platform): string => join(appsDir, appEntry(platform).file);

/** Makes sure the pinned app is in apps/: reuses a file with the right checksum, else downloads it. */
export async function ensureApp(platform: Platform): Promise<string> {
  const app = appEntry(platform);
  const target = appPath(platform);

  if (existsSync(target) && sha256(await readFile(target)) === app.sha256) {
    console.log(`✔ ${app.name} ${app.version} already in apps/ (checksum OK)`);
    return target;
  }

  console.log(`↓ ${app.name} ${app.version} from ${app.url}`);
  const response = await fetch(app.url);
  if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`);
  const data = new Uint8Array(await response.arrayBuffer());

  const actual = sha256(data);
  if (actual !== app.sha256) {
    throw new Error(
      `Checksum mismatch for ${app.file}: expected ${app.sha256}, got ${actual}. File not saved.`,
    );
  }

  // Write to a temporary name first, so a broken download never looks like a valid app.
  await mkdir(appsDir, { recursive: true });
  const partial = `${target}.partial`;
  await writeFile(partial, data);
  try {
    await rename(partial, target);
  } catch (error) {
    await unlink(partial).catch(() => undefined);
    throw error;
  }
  console.log(`✔ Saved apps/${app.file} (${(data.length / 1e6).toFixed(1)} MB, checksum OK)`);
  return target;
}
