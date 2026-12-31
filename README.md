# playwright-k6-quality-lab-26

[![CI](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/actions/workflows/ci.yml/badge.svg)](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/actions/workflows/ci.yml)
[![iOS](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/actions/workflows/ios.yml/badge.svg)](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/actions/workflows/ios.yml)

A test automation portfolio project: a **Playwright + TypeScript** framework for UI and API
testing, a pytest API suite, performance tests (k6), AI failure triage and native
Android and iOS tests with **Appium + WebdriverIO**.

The web system under test is [QuickPizza](https://github.com/grafana/quickpizza), an open-source
demo app by Grafana, running locally in Docker. The mobile suite tests the
[Sauce Labs My Demo App](https://github.com/saucelabs/my-demo-app-android), an open-source demo
shop, and [our own small app for QuickPizza](apps/quickpizza-mobile/README.md), on an Android
emulator and an iOS simulator. Nothing in this repo touches a real production system.

## See it in action

Output of a scheduled nightly run
([CI #162](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/actions/runs/52733245821)).
GitHub shows job summaries only to signed-in users, so they are copied here.

**Pipeline**: five suites run in parallel; `ci-gate` is the one required check, and
`nightly-report` opens or closes the nightly issue.

![CI pipeline: setup, then test, api-python, mobile, mobile-quickpizza and perf-smoke, then ci-gate and nightly-report](docs/images/ci-pipeline.png)

**Playwright**: 119 tests on Chromium, Firefox and WebKit, the slowest steps and tests, failure
triage, and a known app bug that still reproduces.

<img src="docs/images/ci-test-summary.png" width="720" alt="Playwright job summary: step timeline, slowest steps and tests, failure triage, known issues">

**Android, Sauce Labs app**: every test with its tags and time; ⚠️ rows pass because they confirm
a known app bug, each linked to its issue.

<img src="docs/images/ci-mobile-summary.png" width="720" alt="Android job summary: 14 tests, 3 confirming known app bugs, with tags and durations">

**Android, our QuickPizza app**: sign-in, recommendation, rating and the A/B test.

<img src="docs/images/ci-quickpizza-app-summary.png" width="720" alt="QuickPizza app job summary: 21 tests passed, with tags and durations">

**k6 smoke**: thresholds and percentiles of the measured journey.

<img src="docs/images/ci-k6-summary.png" width="560" alt="k6 smoke summary: all thresholds passed, request count, error rate and p95/p99 durations">

## What it shows

- **Page Object Model** with one base class, reusable components and every locator in one place
- **Fixture-based tests**: pages, API clients, users and signed-in sessions are injected, never
  built inside a spec
- **Role-based sessions**: guest, user and admin through `storageState`, plus API sign-in with
  an identity check (QuickPizza silently accepts unknown tokens, so the suite verifies who it
  is logged in as)
- **UI and API tests** sharing one typed API client
- **The same API tested in Python too**: pytest with pydantic contract checks, ruff and strict
  mypy ([api-python](api-python/README.md))
- **Native mobile tests** with Appium and WebdriverIO: screen objects, a pinned app checked by
  SHA-256, a fresh app per test; Android and iOS both run in CI ([mobile](mobile/README.md))
- **Negative and security-minded API checks**: cross-user access, token handling, no user
  enumeration on login
- **Accessibility checks with axe**: six screens against WCAG 2.2 A and AA. Automated rules find
  only part of the problems; keyboard and screen-reader use still need a manual test
- **Known app bugs documented as tests** (`test.fail()`, `xfail`, `knownIssue()`): they fail
  loudly once the bug is fixed, and each one links its GitHub issue
  ([#3](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/3),
  [#27](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/27),
  [#28](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/28),
  [#29](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/29),
  [#71](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/71),
  [#72](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/72),
  [#73](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/73))
- **One command and one tag list for every suite**: `npm run qa -- api py --tag security` runs
  the same selection in Playwright, pytest and WebdriverIO; tags come from one file
  ([tags.json](tags.json)) and a typo fails before anything runs
- **Custom step timeline reporter**: slowest steps, flaky tests and a per-step timeline for
  every failure, written to the GitHub Actions job summary
- **Failure triage**: every CI run sorts failures into environment, flaky, test data, test
  code, selector/UI change or product bug, with a next step; Claude can add a second opinion
- **Log redaction**: any key that names a secret (`accessToken`, `x-api-key`, `Set-Cookie` ...)
  and `Bearer` / `Basic` / `Token` header values are masked in debug output, with unit tests
- **Architecture enforced by lint, not just documented**: specs cannot query the page, skip
  the shared fixtures or use hard waits; ESLint fails the commit and the pull request
- **AI-assisted, human-approved changes**: Claude can open pull requests from issues; a code
  owner must approve every one before it merges
- **CI on every pull request**: commit message check, typecheck, ESLint, Prettier, the full
  suite, HTML report as an artifact. `main` is protected and only accepts green pull requests.
  The slower suites (pytest, Android, k6) run only when a pull request touches their files
- **Nightly run on `main`**: every suite, plus Firefox and WebKit, against the newest
  QuickPizza release; a red night opens one issue that closes itself when the run is green again.
  iOS has its own nightly

## Architecture

```mermaid
flowchart LR
  subgraph Tests
    UI[UI specs<br/>guest · user · admin · mobile]
    API[API specs<br/>users · ratings · pizza · catalog]
    Setup[auth.setup<br/>saves sessions]
  end

  subgraph Framework["src/"]
    Fixtures[baseTest fixtures<br/>role · pages · users · clients]
    Pages[Page objects<br/>BasePage → Home / Login / Admin]
    Components[Components<br/>RecommendationCard]
    Client[QuickPizzaClient<br/>typed API wrapper]
    Utils[step decorator · matchers<br/>redact · logger · user factory]
    Reporter[Step timeline reporter]
  end

  App[(QuickPizza<br/>Docker :3333)]

  UI --> Fixtures
  API --> Fixtures
  Setup --> Pages
  Fixtures --> Pages
  Fixtures --> Client
  Pages --> Components
  Pages --> Utils
  Client --> Utils
  Pages -->|browser| App
  Client -->|HTTP| App
  Tests -.results.-> Reporter
```

## Quick start

Requirements: Node.js 26 (see `.nvmrc`; with nvm run `nvm use`), Docker. For the Python suite:
[uv](https://docs.astral.sh/uv/). For the mobile suite: Android Studio with one virtual device
(see [mobile/README.md](mobile/README.md)).

```bash
npm ci
npx playwright install chromium
npm run app:up        # starts QuickPizza on http://localhost:3333
npm run test:smoke    # smoke tests of every suite (mobile and app only when an emulator runs)
npm run qa            # everything
npm run report        # opens the Playwright HTML report
```

Copy `.env.example` to `.env` only if you need to change the defaults.

## Running tests

One command shape for every suite. It prints the real runner command before it runs, so you also
learn the Playwright, pytest and WebdriverIO commands underneath.

```bash
npm run qa -- <suites> [options]      # suites: all (default), ui, api, tools, py, mobile, app, perf
npm run qa -- --help                  # every option with examples
```

| Goal                                | Command                                                  |
| ----------------------------------- | -------------------------------------------------------- |
| Smoke tests of every suite          | `npm run test:smoke`                                     |
| Security tests of both API suites   | `npm run qa -- api py --tag security`                    |
| One feature everywhere              | `npm run qa -- all --tag login`                          |
| AND / OR of tags                    | `npm run qa -- api --tag auth --tag security,validation` |
| Our app or the demo app on iOS      | `npm run qa -- app --ios` (or `mobile --ios`)            |
| Accessibility scans (axe)           | `npm run qa -- ui --tag accessibility`                   |
| Leave out known app bugs            | `npm run qa -- mobile --skip-tag known_issue`            |
| One file, by part of its name       | `npm run qa -- mobile --file cart`                       |
| Tests whose name contains a text    | `npm run qa -- py --grep vegetarian`                     |
| Flaky check                         | `npm run qa -- ui --grep "Love it" --repeat 10`          |
| Watch the browser / step through    | `npm run qa -- ui --file home --headed` (or `--debug`)   |
| Playwright UI mode                  | `npm run qa -- ui --ui-mode`                             |
| Only tests affected by your changes | `npm run test:changed`                                   |
| See what would run, without running | `npm run qa -- api --tag smoke --list` (or `--dry`)      |
| k6 load test                        | `npm run qa -- perf --profile load`                      |

`mobile` is the Sauce Labs app and `app` is our own QuickPizza app. Both run on Android, or on an iOS
simulator with `--ios`. `app` tests the last
[build](apps/quickpizza-mobile/README.md#build-and-run), so build again after changing it.

Suites named on the command line must run: a missing emulator or a wrong file name is an error
with a hint. Suites that come from `all` are skipped with the reason instead, and the run ends
with a summary of every suite.

### Tags

Every test carries tags from [tags.json](tags.json), the one list all three runners read.
Playwright and Mocha match them in the title (`--grep @smoke`), pytest as markers (`-m smoke`).
Tags were chosen by what each test checks:

| Group    | Tags                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------- |
| Level    | `smoke`: the main flow of each area, fast                                                                |
| Risk     | `security` (access, sessions, card data), `validation` (bad input refused), `accessibility` (WCAG rules) |
| Status   | `known_issue` (open app bug, added by the helper), `framework` (tool tests)                              |
| Area     | `auth`, `catalog`, `recommendation`, `ratings`, `admin`, `cart`, `checkout`                              |
| Scenario | `registration`, `login`, `tokens`, `shipping`, `payment`                                                 |

A typo cannot slip through: TypeScript only accepts `tag.smoke`-style constants, ESLint checks
tag strings against the list and pytest runs with `--strict-markers`.

### Other commands

| Command                                      | What it does                                        |
| -------------------------------------------- | --------------------------------------------------- |
| `npm run triage`                             | Explain the last run's failures                     |
| `npm run mobile:emulator`                    | Starts the first Android virtual device             |
| `npm run mobile:devices`                     | Lists running devices and emulators                 |
| `npm run test:ios`                           | Runs the iOS suite on a simulator (macOS, Xcode)    |
| `npm run test:quickpizza:android` / `:ios`   | Runs the tests of our own QuickPizza app            |
| `npm run ab:server`                          | Starts the app's [A/B test](docs/ab-test.md) server |
| `npm run mobile:fetch-app`                   | Downloads the pinned demo app (SHA-256 checked)     |
| `npm run lint` / `npm run lint:fix`          | Architecture and test-quality rules                 |
| `npm run lint:py`                            | ruff and strict mypy for the Python suite           |
| `DEBUG=qa npx playwright test --project=api` | API debug logs (secrets redacted)                   |
| `TEST_ENV=local\|ci\|remote`                 | Timeout profile                                     |

The short scripts still work: `npm test`, `test:ui`, `test:api`, `test:py`, `test:mobile`,
`perf:smoke`, `perf:load`, `perf:stress`.

## Test projects

| Project        | Folder               | Notes                                              |
| -------------- | -------------------- | -------------------------------------------------- |
| `setup`        | `tests/setup`        | Logs in through the UI and saves user/admin state  |
| `ui`           | `tests/ui`           | Guest and per-test signed-in users, Desktop Chrome |
| `ui-signed-in` | `tests/ui/signed-in` | Starts from a saved admin session                  |
| `mobile-web`   | `tests/ui/guest`     | Same guest journeys on Pixel 7                     |
| `api`          | `tests/api`          | HTTP only, never starts a browser (lint-enforced)  |
| `tools`        | `tests/tools`        | Unit tests: triage, `qa` command, log redaction    |

## Project structure

```text
src/
  api/          typed QuickPizza client and response types
  components/   reusable UI parts (RecommendationCard)
  config/       env and timeout profiles
  data/         test data factories (unique users, tokens)
  fixtures/     baseTest (fixtures and options) and custom matchers
  flows/        multi-step flows (API sign-in + identity check)
  pages/        page objects on top of BasePage
  reporters/    step timeline reporter
  utils/        @step decorator, logger, redaction, axe scan
tests/
  api/  setup/  tools/  ui/
api-python/     pytest API suite (client, pydantic models, fixtures)
apps/quickpizza-mobile/  our own Expo app for QuickPizza (own packages)
mobile/         Appium + WebdriverIO Android and iOS suite (own npm workspace)
tools/
  run/          npm run qa: one command and option set for every runner
  ab-server/    local server for the app's A/B test
  version/      npm run version:set: one version in every package
  triage/       failure triage (rules + optional Claude second opinion)
tags.json       the test tags every suite uses
.github/        CI workflows, shared Android emulator action, PR and issue templates, CODEOWNERS
.claude/skills/ step-by-step workflow for adding a test (used by AI assistants)
CLAUDE.md       project rules for AI assistants
```

## Performance tests (k6)

Requires [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/). Only ever run against the
local QuickPizza.

| Command               | Scenario                                         | Key thresholds                   |
| --------------------- | ------------------------------------------------ | -------------------------------- |
| `npm run perf:smoke`  | 1 user, 30 s (runs in CI when `perf/` changes)   | errors < 1%, p95 < 500 ms        |
| `npm run perf:load`   | ramp to 20 users, hold 2 min                     | p95 < 800 ms, p99 < 1.5 s        |
| `npm run perf:stress` | arrival rate 5 → 100 req/s, find the break point | aborts if errors > 5%, p95 < 2 s |

Each run writes a markdown and JSON summary to `perf/results/`; CI adds the smoke summary to the
job page.

- **One account per virtual user.** `setup()` registers a pool of users in parallel batches (200
  for stress, about 5 s) and each virtual user signs in as its own one, like real traffic: no
  account collects every rating of the run, and per-user locks or limits would behave as in
  production.
- **Only the journeys are measured.** k6 counts `setup()` requests in its plain metrics, so every
  script runs a scenario named `journey` and thresholds and summaries read
  `metric{scenario:journey}`. Registering 200 users never moves a percentile.
- **On a real product the pool is prepared beforehand.** Live sign-up in `setup()` suits this
  local app. Behind slow password hashing, a rate limit or a WAF it would hit k6's 60 s setup
  timeout, so the accounts would be created once and read from a file with `SharedArray`.

## Design decisions

- **No hard waits, no `networkidle`.** Pages load with `domcontentloaded`, then wait for a
  page-specific ready element and for loaders to disappear. Assertions are web-first.
- **Hydration-safe clicks.** `clickUntil` retries a click until its visible outcome appears,
  instead of sleeping before the click.
- **Force clicks only through a named overlay.** `clickThroughKnownOverlay` forces the click
  only when the element on top is a known layer; any other blocker still fails the test.
- **Unique data per test.** Every test that writes data gets its own user, so tests run in
  parallel and never depend on each other.
- **Specs describe behaviour, page objects hold the how.** Locators live in page objects;
  page-object methods appear as named steps in reports through the `@step` decorator.
- **CI runs in the official Playwright container.** Its version is read from the lockfile, so
  the browser in CI always matches the project. No slow `playwright install --with-deps`.
- **The app under test is pinned.** `docker-compose.yml` names QuickPizza by version and
  digest, and CI reads its image from that line, so a new upstream release cannot turn an
  unchanged pull request red. Dependabot proposes the next version as a PR; the nightly tries
  `:latest` first, so a breaking release shows up before that PR does.
- **Each pull request runs what it can break.** A `setup` job reads the changed files
  ([paths-filter](https://github.com/dorny/paths-filter)): the `test` job (lint and the
  Playwright suite) always runs; pytest, Android and k6 run when their folders, `tags.json`,
  `docker-compose.yml` or the workflow change. The tests of our own app also run when the app or the
  A/B server changes. A filter on the job, not on the workflow, matters:
  a check that never starts would block the merge.
- **One required check gates every job.** `ci-gate` waits for all jobs and is green only if
  each one passed or was skipped by its filter; a job that never got a runner blocks the merge.
  The ruleset asks only for `ci-gate`, so a broken Android or k6 run blocks the merge
  too, and a new job is added in the workflow alone.
- **Our own app is built in CI only when it changed.** The Android build is cached under the hash of
  the app's files, so a pull request that changes only tests, and every night, tests the saved build.
- **iOS runs beside the gate, not in it.** GitHub often has no free macOS runner and drops the job
  after 15 minutes, which says nothing about the code. So iOS has its own workflow and badge
  (`ios.yml`): every iOS test runs when a mobile change lands on `main` and every night. The price:
  CI can find an iOS-only bug after the merge, so mobile changes are first run on a local simulator.
- **Dependencies stay current through tested PRs.** Dependabot opens weekly update PRs; a new
  Playwright (and Chrome) only lands after the full suite passed on it and a code owner approved.
- **Releases mark finished milestones.** A version is tagged on `main` after a green nightly
  ([semver](https://semver.org): a new platform or suite is a minor version). Its notes are
  generated from the merged pull requests, grouped by label (`.github/release.yml`).
  `npm run version:set -- 1.1.0` (or `minor`) updates every package, both
  lockfiles and the version inside the app at once.

## One API, two languages

The QuickPizza API is tested twice on purpose: in TypeScript with Playwright (`tests/api`) and in
Python with pytest ([`api-python/`](api-python/README.md)). Both use the same design, so the
choice of language is a detail, not a rewrite:

| Idea                  | TypeScript (Playwright)           | Python (pytest)                          |
| --------------------- | --------------------------------- | ---------------------------------------- |
| Client, no assertions | `src/api/QuickPizzaClient.ts`     | `src/quickpizza_api/client.py`           |
| Fresh user per test   | `newUser` / `userApi` fixtures    | `new_user` / `user_api` fixtures         |
| Response shape        | TypeScript types, custom matchers | pydantic models (strict contract checks) |
| Data-driven cases     | `for` loop over a table           | `@pytest.mark.parametrize`               |
| Known app bug         | `test.fail(title, knownIssue())`  | `xfail(strict=True)` + `known_issue`     |
| Tags                  | `{ tag: [tag.smoke] }`            | `@pytest.mark.smoke`                     |
| Parallel runs         | Playwright workers                | `pytest-xdist` (`-n auto`)               |
| Static checks         | `tsc`, ESLint, Prettier           | mypy (strict), ruff                      |

## Web and native mobile

The repo has two kinds of mobile tests, on purpose:

| Question       | Playwright `mobile-web` project          | Appium suite (`mobile/`)              |
| -------------- | ---------------------------------------- | ------------------------------------- |
| What is tested | The QuickPizza website on a phone screen | A native app (Android, iOS)           |
| Runs on        | Chromium emulating a Pixel 7             | Android emulator, iOS simulator       |
| Locators       | Role, label, text (DOM)                  | Accessibility id, resource id         |
| Objects        | Page objects (`src/pages`)               | Screen objects (`mobile/src/screens`) |
| Shared         | Layers, locator priority, lint rules     | Layers, locator priority, lint rules  |

Locators are not shared between web and native: the UI trees are different. The design is shared.
For the path of one command from a spec to the phone, see
[How a run works](mobile/README.md#how-a-run-works).

## Failure triage

`npm run triage` reads `test-results/results.json` after a run and explains every failure:

| Category                 | Typical signal                                     | Next step                          |
| ------------------------ | -------------------------------------------------- | ---------------------------------- |
| 🔌 Environment           | `ECONNREFUSED`, browser missing, 502/503/504       | Fix the stack, then re-run         |
| 🎲 Flaky                 | Passed on retry, or a different error each attempt | `--repeat-each=10`, compare traces |
| 🗃️ Test data             | "already taken", 409, missing session file         | Unique data per test               |
| 🧩 Test code             | `TypeError`, strict mode violation                 | Fix the test or page object        |
| 🔎 Selector or UI change | Element never appeared                             | Check trace, update page object    |
| 🐞 Product bug           | Same assertion fails the same way on every attempt | Reproduce, open an app bug         |
| ✅ Known issue fixed?    | A `test.fail()` test passed                        | Close the issue, remove the mark   |

It also groups failures that share one error, warns when most failures are environment problems,
and lists known issues that still reproduce. CI adds the report to the job summary.

- **Rules first.** The categories come from plain rules in `tools/triage/classify.ts`: free,
  fast and the same on every run. Unit tests cover each rule against a real Playwright report
  (`tools/triage/examples/sample-results.json`).
- **AI as a second opinion.** `npm run triage -- --ai` sends a short, redacted digest (titles,
  file:line, first error lines; no traces or screenshots) to Claude through the local Claude
  Code CLI and adds its view next to each rule verdict. It needs no API key in the repo and
  never runs in CI. It uses Sonnet at medium effort by default (short classification
  does not need the largest model); `--model` and `--effort` change that for a hard case.

Example output: [sample-triage.md](tools/triage/examples/sample-triage.md). Try it on the sample
report:

```bash
npm run triage -- --input tools/triage/examples/sample-results.json
```

## Quality gates

Rules are checked by tools, so they hold no matter who (or which AI assistant) writes the code.

| Rule                                                         | Enforced by                            |
| ------------------------------------------------------------ | -------------------------------------- |
| Specs never query the page; locators live in page objects    | ESLint (`no-restricted-syntax`)        |
| Specs import `test`/`expect` from `@/fixtures/baseTest` only | ESLint (`no-restricted-imports`)       |
| No hard waits, `networkidle`, `force: true`, `test.only`     | ESLint (`eslint-plugin-playwright`)    |
| No `if` inside tests; every test asserts something           | ESLint (`eslint-plugin-playwright`)    |
| Framework code (`src/`) never imports from `tests/`          | ESLint (`no-restricted-imports`)       |
| Conventional Commits, header at most 72 characters           | commitlint, in a git hook and in CI    |
| Types, formatting and lint pass before every commit          | husky pre-commit hook                  |
| Python code is typed and linted (when `api-python/` changes) | husky pre-commit hook (ruff, mypy)     |
| Mobile specs never call `$`/`$$` or the driver; no `.skip`   | ESLint (`no-restricted-syntax`)        |
| Tags exist in `tags.json`                                    | TypeScript, ESLint, `--strict-markers` |
| Mobile types are checked (when files it uses change)         | husky pre-commit hook                  |
| Nothing reaches `main` without a green pull request          | GitHub ruleset and required checks     |

The ruleset on `main` asks for a pull request, one approval from a code owner and one green
required check: `ci-gate`, which is green only when every job passed or was skipped by its
filter. The branch must also be up to date with `main` before it merges, so checks always run on
the code that lands.

Rules that need judgement (reuse before adding a method, one behaviour per test, locator
priority) are written down in [CLAUDE.md](CLAUDE.md) and in the
[add-test workflow](.claude/skills/add-test/SKILL.md).

## AI-assisted workflow

An AI assistant can do small tasks here, but it gets no shortcut: its changes go through the
same pull request, CI and review as anyone else's.

1. The owner opens an issue and writes `@claude` with the task.
2. Claude works on its own branch, follows [CLAUDE.md](CLAUDE.md), runs typecheck, lint and
   Prettier, and commits as `claude[bot]`.
3. Claude opens a pull request only after the owner approves it in the issue.
4. CI runs the commit check and every suite the change can affect.
   The bot's workflow is limited on purpose: only the owner can start it, it may run only
   typecheck, lint, Prettier and `gh pr create`, one run stops after 30 turns, and the action is
   pinned to a release commit because it holds the token.
5. [CODEOWNERS](.github/CODEOWNERS) asks the owner for a review. The ruleset blocks the merge
   until a code owner approves.

Example: [issue #12](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/12) →
[pull request #13](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/pull/13), opened
by `claude[bot]`, approved and merged by the owner.

Only the repo owner can start the bot ([claude.yml](.github/workflows/claude.yml)), so comments
from other people never run it.

## Roadmap

- [x] Playwright framework: UI, API, mobile, CI, step timeline reporter
- [x] `perf/`: k6 smoke, load and stress scripts with thresholds (CI runs smoke)
- [x] `tools/`: failure triage with rules in CI and an optional Claude second opinion
- [x] Python pytest API suite ([api-python](api-python/README.md))
- [x] Appium mobile tests on the Sauce Labs demo app ([mobile](mobile/README.md))
- [x] iOS run of the same mobile suite (XCUITest), locally and in CI
- [x] Our own Expo app for QuickPizza with an A/B test, built and tested in CI on Android

## Author

Mustafa · QA / test automation
