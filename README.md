# playwright-k6-quality-lab-26

[![CI](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/actions/workflows/ci.yml/badge.svg)](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/actions/workflows/ci.yml)

A test automation portfolio project: a **Playwright + TypeScript** framework for UI and API
testing, with performance tests (k6) and AI failure triage on the roadmap.

The system under test is [QuickPizza](https://github.com/grafana/quickpizza), an open-source demo
app by Grafana, running locally in Docker. Nothing in this repo touches a real production system.

## What it shows

- **Page Object Model** with one base class, reusable components and every locator in one place
- **Fixture-based tests**: pages, API clients, users and signed-in sessions are injected, never
  built inside a spec
- **Role-based sessions**: guest, user and admin through `storageState`, plus API sign-in with
  an identity check (QuickPizza silently accepts unknown tokens, so the suite verifies who it
  is logged in as)
- **UI and API tests** sharing one typed API client
- **Negative and security-minded API checks**: cross-user access, token handling, no user
  enumeration on login
- **Known app bug documented as a test** (`test.fail()`) and tracked in
  [issue #3](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/3)
- **Custom step timeline reporter**: slowest steps, flaky tests and a per-step timeline for
  every failure, written to the GitHub Actions job summary
- **Log redaction**: tokens, passwords and cookies are masked in debug output
- **Architecture enforced by lint, not just documented**: specs cannot query the page, skip
  the shared fixtures or use hard waits; ESLint fails the commit and the pull request
- **AI-assisted, human-approved changes**: Claude can open pull requests from issues; a code
  owner must approve every one before it merges
- **CI on every pull request**: commit message check, typecheck, ESLint, Prettier, the full
  suite, HTML report as an artifact. `main` is protected and only accepts green pull requests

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

Requirements: Node.js 20+, Docker.

```bash
npm ci
npx playwright install chromium
npm run app:up        # starts QuickPizza on http://localhost:3333
npx playwright test   # all projects
npm run report        # opens the HTML report
```

Copy `.env.example` to `.env` only if you need to change the defaults.

### Useful commands

| Command                                      | What it does                                      |
| -------------------------------------------- | ------------------------------------------------- |
| `npm run test:api`                           | API tests only                                    |
| `npm run test:ui`                            | Desktop UI tests                                  |
| `npx playwright test --project=mobile`       | Guest journeys on a Pixel 7 viewport              |
| `npx playwright test --headed --workers=1`   | Watch the browser                                 |
| `npx playwright test --ui`                   | Playwright UI mode                                |
| `npx playwright test --repeat-each=10`       | Flakiness check                                   |
| `npm run lint`                               | Architecture and test-quality rules               |
| `npm run lint:fix`                           | Fix lint problems that can be fixed automatically |
| `DEBUG=qa npx playwright test --project=api` | API debug logs (secrets redacted)                 |
| `TEST_ENV=local\|ci\|remote`                 | Timeout profile                                   |

## Test projects

| Project        | Folder               | Notes                                              |
| -------------- | -------------------- | -------------------------------------------------- |
| `setup`        | `tests/setup`        | Logs in through the UI and saves user/admin state  |
| `ui`           | `tests/ui`           | Guest and per-test signed-in users, Desktop Chrome |
| `ui-signed-in` | `tests/ui/signed-in` | Starts from a saved admin session                  |
| `mobile`       | `tests/ui/guest`     | Same guest journeys on Pixel 7                     |
| `api`          | `tests/api`          | HTTP only, no browser                              |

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
  utils/        @step decorator, logger, redaction
tests/
  api/  setup/  ui/
.github/        CI workflow, PR and issue templates, CODEOWNERS
.claude/skills/ step-by-step workflow for adding a test (used by AI assistants)
CLAUDE.md       project rules for AI assistants
```

## Performance tests (k6)

Requires [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/). Only ever run against the
local QuickPizza.

| Command               | Scenario                                         | Key thresholds                   |
| --------------------- | ------------------------------------------------ | -------------------------------- |
| `npm run perf:smoke`  | 1 user, 30 s (runs in CI on every PR)            | errors < 1%, p95 < 500 ms        |
| `npm run perf:load`   | ramp to 20 users, hold 2 min                     | p95 < 800 ms, p99 < 1.5 s        |
| `npm run perf:stress` | arrival rate 5 → 100 req/s, find the break point | aborts if errors > 5%, p95 < 2 s |

Each run writes a markdown and JSON summary to `perf/results/`; CI adds the smoke summary to the
job page.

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

## Quality gates

Rules are checked by tools, so they hold no matter who (or which AI assistant) writes the code.

| Rule                                                         | Enforced by                              |
| ------------------------------------------------------------ | ---------------------------------------- |
| Specs never query the page; locators live in page objects    | ESLint (`no-restricted-syntax`)          |
| Specs import `test`/`expect` from `@/fixtures/baseTest` only | ESLint (`no-restricted-imports`)         |
| No hard waits, `networkidle`, `force: true`, `test.only`     | ESLint (`eslint-plugin-playwright`)      |
| No `if` inside tests; every test asserts something           | ESLint (`eslint-plugin-playwright`)      |
| Framework code (`src/`) never imports from `tests/`          | ESLint (`no-restricted-imports`)         |
| Conventional Commits, header at most 72 characters           | commitlint, in a git hook and in CI      |
| Types, formatting and lint pass before every commit          | husky pre-commit hook                    |
| Nothing reaches `main` without a green pull request          | GitHub ruleset and required status check |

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
4. CI runs the commit check, the full suite and the k6 smoke test.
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
- [ ] `tools/`: AI triage that classifies failures as real bug, flaky or environment
- [ ] Python pytest API suite
- [ ] Appium mobile tests on the Sauce Labs demo app

## Author

Mustafa · QA / test automation
