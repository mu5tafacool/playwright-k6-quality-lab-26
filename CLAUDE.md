# Project rules for AI assistants

This repo is a public QA portfolio. An AI assistant writes most of the code; the owner reviews
every change. These rules apply to any assistant (Claude Code or other) working here.

## Commits and branches

- Conventional Commits, enforced by commitlint (`commitlint.config.mjs`) through a git hook
  and again in CI: `type(scope): subject`, header at most 72 characters.
  - Types: `feat`, `fix`, `test`, `perf`, `docs`, `ci`, `chore`, `refactor`, `build`, `revert`.
  - Scope is optional. Folder names under `src/`, `tests/`, `perf/`, `tools/`, `api-python/`
    and `mobile/` are known scopes; other scopes only warn.
  - Put details in the body, never in the header.
- One branch per change, named like the commit type: `feat/...`, `fix/...`, `docs/...`, `chore/...`.
- Never commit to `main` directly; `main` is protected and only takes green pull requests.
- Never push, open a pull request or change GitHub settings without the owner's approval.
- Pull requests use `.github/pull_request_template.md`; set labels and the milestone.

## Before a commit

- `npm run typecheck`, `npm run lint` and `npm run format:check` (also run by the pre-commit hook).
- `npx playwright test` for any change under `src/` or `tests/`.
- `--repeat-each=10` when the change touches waiting, clicking or timing.
- `npm run perf:smoke` for changes under `perf/`.

## Architecture

Layers, from the top: **spec → fixture (`@/fixtures/baseTest`) → flow / page / component / api client**.
Each layer only uses the layers below it. ESLint enforces the parts that a tool can check.

- **Specs** describe behaviour. They get pages, clients and users from fixtures and never build
  them, never query `page` directly and never import `@playwright/test` (type imports are fine).
- **Page objects** (`src/pages`, on top of `BasePage`) hold locators and actions for one screen.
  Actions are marked with `@step()`. They may wait for a ready state with an `expectX()` guard,
  but the pass/fail decision about a behaviour belongs in the spec.
- **Components** (`src/components`) are UI parts used on more than one page.
- **Flows** (`src/flows`) are goals that span pages or mix API and browser ("be signed in as X").
- **API client** (`src/api`) is the only place that knows endpoints; responses are typed.
  API specs (`tests/api`) never ask for `page`, `context`, `browser` or a page object, so the
  `api` project runs without a browser (lint-enforced). Need a signed-in browser? It is a UI test.
- **Test data** comes from factories in `src/data`. No fixed usernames or shared accounts.
- Import from `src/` with the `@/` alias in tests (`@/pages/HomePage`), never with `../../src`.

Reuse before adding:

- Search `src/` for an existing method before writing a new one. Extend the page object or
  component that owns the screen instead of adding helpers to specs.
- Extract shared code when it is needed a third time, not before. No abstractions "for later".

Locator priority: `getByRole` → `getByLabel` / `getByPlaceholder` → `getByText` → `getByTestId`
→ CSS id. Never XPath, never position-based CSS (`nth-child`).

Test shape:

- One behaviour per test; the title states the expected behaviour ("rejects stars outside 1–5").
- No `if` in tests; use separate tests or a data table that maps to separate tests.
- Use `test.step` for phases in long tests and `expect.soft` for independent checks of one result.
- Follow `.claude/skills/add-test/SKILL.md` when adding a test.

## Tags

Every test is tagged from `tags.json`, the one list that Playwright, pytest and WebdriverIO read.
Pick tags by reading what the test checks, not by its file name:

- One **area** tag per describe/class (`auth`, `catalog`, `recommendation`, `ratings`, `admin`,
  `cart`, `checkout`), plus a **scenario** tag when it narrows the flow (`registration`,
  `login`, `tokens`, `shipping`, `payment`).
- `smoke` only for the main happy path of an area: about one or two tests per area and suite.
- `security` when the test checks access, sessions, passwords or sensitive data on screen;
  `validation` when it checks that wrong or missing input is refused; `accessibility` for axe
  scans. A new screen gets one in `tests/ui/accessibility` with `toHaveNoA11yViolations()`.
- Never write `known_issue` by hand; the known-issue helpers add it. `framework` is for tests of
  the test tools.
- Same behaviour, same tags in every suite (the TS and Python API tests mirror each other).
- Syntax: Playwright `{ tag: [tag.smoke] }` (always an array), pytest `@pytest.mark.smoke`,
  mobile `tagged('title', tag.smoke)`. A new tag goes into `tags.json` first, with a group and a
  description, in the same pull request that uses it.
- Run tests with `npm run qa -- <suites> [options]` (`--help` lists them); it prints the real
  runner command.

## Test code

- No `waitForTimeout`, no `networkidle`, no blanket `force: true`. Use web-first assertions,
  `clickUntil` for hydration and `clickThroughKnownOverlay` only for a named overlay.
- Every test that writes data creates its own user (`buildUser`), so tests stay parallel-safe.
- New app bugs found by tests: open a GitHub issue from the "Bug in the app under test"
  template, then `test.fail(title, knownIssue(<issue>, '<what is wrong>', ...tags), body)`.

## Python API suite (`api-python/`)

- Same layering as the TypeScript suite: tests → fixtures (`tests/conftest.py`) → client
  (`src/quickpizza_api/client.py`). The client has no assertions; tests never build URLs.
- Validate response bodies with the pydantic models in `models.py` (`response.parse(Model)`).
  Use `Strict` models when the full contract is known, `Loose` when only some fields matter.
- Every test that writes data gets its own user (`new_user`, `user_api`, `other_user_api`).
- App bugs: `@pytest.mark.xfail(strict=True)` plus `@pytest.mark.known_issue(...)` and a GitHub
  issue. Never a plain `skip`.
- Markers come from `tags.json` (registered in `tests/conftest.py`); `--strict-markers` rejects
  any other name.
- Before a commit: `npm run lint:py` (ruff, ruff format, mypy strict) and `npm run test:py`.

## Mobile suite (`mobile/`)

- Own npm workspace: Appium (UiAutomator2, XCUITest) + WebdriverIO + Mocha, TypeScript. The same
  specs run on Android and iOS. See `mobile/README.md`.
- Same layering: specs (`tests/*.e2e.ts`) → flows (`src/flows`) → screens (`src/screens`, on top
  of `BaseScreen`) / components (`src/components`) → `src/selectors.ts`.
- Specs never call `$`, `$$`, `browser` or `driver`; they use screens and flows, imported with the
  `@mobile/` alias. ESLint enforces this.
- Two apps, one framework: the Sauce Labs demo app (`src/`, `tests/*.e2e.ts`) and our own
  QuickPizza app (`src/quickpizza`, `tests/quickpizza`). Code that both use (`BaseScreen`,
  `src/flows/app.ts`, `src/selectors.ts`, `config/`) is tested with both after a change.
- Our own app: find elements with `testId()` and the app's `testIds.ts`, create users with
  `registerUser()`, and check saved data over the API. Rebuild the app after changing it.
- Build every locator with `src/selectors.ts`. Priority: accessibility id (`a11y`) → resource id
  (`resourceId`) → text; on iOS a predicate (`iosPredicate`) where there is no id. Never XPath,
  never screen coordinates (one documented exception: `closeNumberPad` in `BaseScreen`).
- Platform differences: list both values with `byPlatform({ android, ios })` in screens. Specs hold
  no platform checks.
- Every test starts from a fresh app (the Mocha hook in `mobile/config/mocha-hooks.ts` clears
  its data), so tests never depend on each other.
- A screen's `trait` must be an element at the top of the screen. Use `BaseScreen` helpers
  (`tap`, `fill`, `textOf`, `isPresent`); they scroll to the element on small screens.
  To ask if a screen opened, use `appears()`, which waits.
- App bugs: `knownIssue(title, { issue, bug, tags }, body)` from `@mobile/known-issue.ts`, with
  the GitHub issue number. A bug in one app only also gets `on: 'ios'` or `on: 'android'`. Never
  `.skip`.
- The Sauce Labs app version and its SHA-256 are pinned in `mobile/app.config.json`; update both together.
- Only test the Sauce Labs demo app and our own QuickPizza app, on an emulator, a simulator or a test device.
- Before a commit: `npm run typecheck -w mobile`. For any change under `mobile/src` or
  `mobile/tests` also `npm run test:mobile` (with an emulator running) and `npm run test:ios`:
  pull requests do not run iOS, so an iOS failure would only show after the merge.
- For our own app the commands are `npm run test:quickpizza:android` and `test:quickpizza:ios`. CI
  builds the app and runs the Android ones; the iOS ones run only locally, so run them before a pull
  request that changes the app or its tests.

## Safety and privacy

- Only test the local QuickPizza (`http://localhost:3333`). Never point UI, API or k6 tests at
  a real website.
- The mobile suite only tests the Sauce Labs My Demo App, a public demo app, and our own app in
  `apps/quickpizza-mobile`, which talks to the local QuickPizza.
- No secrets, tokens, real credentials or personal data in code, logs, reports or commits.
  `.env` stays out of git.
- Write all code fresh; do not copy code from other projects or employers.
