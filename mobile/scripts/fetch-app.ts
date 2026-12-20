// Downloads the pinned app ahead of a run (CI does this in its own step, so it can be cached).
// Usage: npm run mobile:fetch-app          (Android)
//        npm run mobile:fetch-app -- ios
import { ensureApp, platforms } from '../src/app-files.ts';

const requested = process.argv[2] ?? 'android';
const platform = platforms.find((name) => name === requested);
if (!platform) {
  throw new Error(`Unknown platform "${requested}". Use one of: ${platforms.join(', ')}`);
}

await ensureApp(platform);
