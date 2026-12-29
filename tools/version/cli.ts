/**
 * Sets one version everywhere: npm run version:set -- 1.2.0 (or patch, minor, major).
 *
 * `npm version` covers the root and its workspaces. The Expo app has its own lockfile, and app.json
 * holds the version a phone shows, so both get the new version here.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const app = path.join(root, 'apps/quickpizza-mobile');
const wanted = process.argv[2];

function npmVersion(cwd: string, version: string, ...flags: string[]): void {
  const args = ['version', version, '--no-git-tag-version', '--allow-same-version', ...flags];
  const { status } = spawnSync('npm', args, { cwd, stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

if (!wanted || wanted.startsWith('-')) {
  console.error('Usage: npm run version:set -- <1.2.0 | patch | minor | major>');
  process.exit(2);
}

npmVersion(root, wanted, '--workspaces', '--include-workspace-root');
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
  version: string;
};
npmVersion(app, version);

// Only the version text changes, so the file keeps its formatting.
const appJson = path.join(app, 'app.json');
writeFileSync(
  appJson,
  readFileSync(appJson, 'utf8').replace(/("version": ")[^"]+/, (_, key: string) => key + version),
);
console.log(`\nEvery package and the app are at ${version}.`);
