// Downloads the app under test, pinned by version and SHA-256 in app.config.json.
// The app is not committed to git: this script makes every machine (and CI) test the exact same build.
// Usage: npm run fetch-app -w mobile -- [android]
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

interface AppEntry {
  name: string;
  version: string;
  file: string;
  url: string;
  sha256: string;
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const appsDir = join(root, 'apps');

const sha256 = (data: Uint8Array): string => createHash('sha256').update(data).digest('hex');

async function fetchApp(platform: string): Promise<void> {
  const config = JSON.parse(await readFile(join(root, 'app.config.json'), 'utf8')) as Record<
    string,
    AppEntry
  >;
  const app = config[platform];
  if (!app) throw new Error(`No app for "${platform}" in app.config.json`);

  const target = join(appsDir, app.file);
  if (existsSync(target) && sha256(await readFile(target)) === app.sha256) {
    console.log(`✔ ${app.name} ${app.version} already in apps/ (checksum OK)`);
    return;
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
  await rename(partial, target).catch(async (error: unknown) => {
    await rm(partial, { force: true });
    throw error;
  });
  console.log(`✔ Saved apps/${app.file} (${(data.length / 1e6).toFixed(1)} MB, checksum OK)`);
}

await fetchApp(process.argv[2] ?? 'android');
