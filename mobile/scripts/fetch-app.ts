// Downloads the pinned app ahead of a run (CI does this in its own step, so it can be cached).
// Usage: npm run mobile:fetch-app
import { ensureApp } from '../src/app-files.ts';

await ensureApp('android');
