// Commit message rules (Conventional Commits), checked locally by a git hook and again in CI.
// Kept flexible on purpose: only the header shape is strict, style rules are warnings.
import { readdirSync } from 'node:fs';

const ERROR = 2;
const WARN = 1;

/** Scopes come from the project folders, so a new folder is a valid scope without editing this file. */
function folderScopes() {
  const roots = ['src', 'tests', 'perf', 'tools', 'api-python', 'mobile', 'apps'];
  const scopes = new Set(['deps', 'ci', 'readme', 'config', ...roots]);
  for (const root of roots) {
    try {
      for (const entry of readdirSync(root, { withFileTypes: true })) {
        if (entry.isDirectory() && entry.name !== 'results') scopes.add(entry.name);
      }
    } catch {
      // folder does not exist yet
    }
  }
  return [...scopes].sort();
}

const headerMax = Number(process.env.COMMIT_HEADER_MAX ?? 72);

export default {
  extends: ['@commitlint/config-conventional'],
  // Dependabot writes its own messages ("build(deps): bump the playwright group across 1
  // directory ..."), which can pass 72 characters. Its PRs are still tested and reviewed.
  ignores: [(message) => message.includes('Signed-off-by: dependabot[bot]')],
  rules: {
    'type-enum': [
      ERROR,
      'always',
      ['feat', 'fix', 'test', 'perf', 'docs', 'ci', 'chore', 'refactor', 'build', 'revert'],
    ],
    'header-max-length': [ERROR, 'always', headerMax],
    // Flexible: any scope is accepted, unknown ones only warn.
    'scope-enum': [WARN, 'always', folderScopes()],
    'subject-case': [0],
    'body-max-line-length': [WARN, 'always', 100],
    'footer-max-line-length': [0],
  },
};
