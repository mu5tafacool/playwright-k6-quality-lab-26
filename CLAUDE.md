# Project rules for AI assistants

This repo is a public QA portfolio. An AI assistant writes most of the code; the owner reviews
every change. These rules apply to any assistant (Claude Code or other) working here.

## Commits and branches

- Conventional Commits, enforced by commitlint (`commitlint.config.mjs`) through a git hook
  and again in CI: `type(scope): subject`, header at most 72 characters.
  - Types: `feat`, `fix`, `test`, `perf`, `docs`, `ci`, `chore`, `refactor`, `build`, `revert`.
  - Scope is optional. Folder names under `src/`, `tests/`, `perf/`, `tools/` are known scopes;
    other scopes only warn.
  - Put details in the body, never in the header.
- One branch per change, named like the commit type: `feat/...`, `fix/...`, `docs/...`, `chore/...`.
- Never commit to `main` directly; `main` is protected and only takes green pull requests.
- Never push, open a pull request or change GitHub settings without the owner's approval.
- Pull requests use `.github/pull_request_template.md`; set labels and the milestone.

## Before a commit

- `npm run typecheck` and `npm run format:check` (also run by the pre-commit hook).
- `npx playwright test` for any change under `src/` or `tests/`.
- `--repeat-each=10` when the change touches waiting, clicking or timing.
- `npm run perf:smoke` for changes under `perf/`.

## Test code

- Page objects hold locators and actions; specs describe behaviour only.
- No `waitForTimeout`, no `networkidle`, no blanket `force: true`. Use web-first assertions,
  `clickUntil` for hydration and `clickThroughKnownOverlay` only for a named overlay.
- Every test that writes data creates its own user (`buildUser`), so tests stay parallel-safe.
- New app bugs found by tests: `test.fail()` with a `known issue` annotation plus a GitHub
  issue from the "Bug in the app under test" template.

## Safety and privacy

- Only test the local QuickPizza (`http://localhost:3333`). Never point UI, API or k6 tests at
  a real website.
- No secrets, tokens, real credentials or personal data in code, logs, reports or commits.
  `.env` stays out of git.
- Write all code fresh; do not copy code from other projects or employers.
