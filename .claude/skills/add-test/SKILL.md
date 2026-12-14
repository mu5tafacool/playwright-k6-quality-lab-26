---
name: add-test
description: Add or change a Playwright UI or API test in this repo the way the suite expects - reuse existing page objects and fixtures, keep specs free of locators, and prove the test is stable. Use whenever asked to write, add, extend or fix a test under tests/.
---

# Add a test

Follow these steps in order. The rules behind them are in `CLAUDE.md` (Architecture, Test code).

## 1. Find what already exists

- Read the spec files in the target folder (`tests/api`, `tests/ui/guest`, `tests/ui/user`,
  `tests/ui/signed-in`) and pick the file the behaviour belongs to. Create a new file only for a
  new feature area.
- Search `src/pages`, `src/components`, `src/flows` and `src/api/QuickPizzaClient.ts` for methods
  that already do what the test needs. Use them as they are when they fit.
- Check `src/fixtures/baseTest.ts` for a fixture that gives the needed state (`newUser`,
  `userApi`, `signedInUser`, `anonymousApi`, pages).

## 2. Add only the missing pieces, in the right layer

- New locator or UI action → the page object or component that owns that screen. Mark actions
  with `@step()`. Follow the locator priority in `CLAUDE.md`.
- New endpoint → a typed method on `QuickPizzaClient` plus its response type in `src/api/types.ts`.
- New starting state used by several tests → a fixture in `baseTest.ts`.
- New test data → a builder in `src/data`, with unique values per call.

## 3. Write the spec

- Import `test` and `expect` from `@/fixtures/baseTest`, anything else from `@/...`.
- One behaviour per test; the title states the expected behaviour.
- Arrange through fixtures and the API, act through the page object or client, assert in the spec.
- No `if`, no hard waits, no `force: true`, no direct `page.locator` / `page.getBy...`.
- Tag it (see "Tags" in `CLAUDE.md`): read what the test checks, then give the describe one area
  tag and the test its scenario, `smoke`, `security` or `validation` tags from `tags.json`.
  Import `tag` from `@/fixtures/baseTest` and always pass an array: `{ tag: [tag.smoke] }`.
  Match the tags of the same behaviour in the other API suite.
- If the test exposes a bug in QuickPizza, tell the owner so they can open an issue with the
  app-bug template, then declare it as
  `test.fail('expected behaviour', knownIssue(<issue>, '<what is wrong>', ...tags), body)`.

## 4. Prove it

Run, and fix until each passes:

```bash
npm run typecheck && npm run lint && npm run format:check
npm run qa -- <ui|api> --file <part of the spec file name>
npm run qa -- <ui|api> --file <part of the spec file name> --repeat 10
npm run qa -- <ui|api> --tag <the tags you added> --list   # the new test is selected
```

For an API test the repeat run is optional unless it depends on timing.

## 5. Finish

- Update the test counts or feature list in `README.md` if they changed.
- Show the owner the diff and a Conventional Commit message (`test(api): ...`, `test(ui): ...`).
  Do not commit, push or open a pull request without their approval.
