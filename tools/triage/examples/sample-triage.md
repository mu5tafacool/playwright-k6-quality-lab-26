## Failure triage

Run: 2 passed, 7 failed, 1 flaky, 0 skipped.

| Category                   | Count |
| -------------------------- | ----: |
| 🔌 Environment             |     2 |
| 🐞 Product bug (candidate) |     1 |
| ✅ Known issue fixed?      |     1 |
| 🔎 Selector or UI change   |     1 |
| 🧩 Test code               |     1 |
| 🗃️ Test data               |     1 |
| 🎲 Flaky                   |     1 |
| 📌 Known issue             |     1 |

### Shared causes

- T3, T4 fail with: `AggregateError: apiRequestContext.get: connect ECONNREFUSED ::N:N`

### Failures

| ID  | Test                                                                    | Category                            | Why                                                                                                                                                            | Next step                                                                                           |
| --- | ----------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| T3  | catalog: tools list loads<br>`demo.spec.ts:13` (default)                | 🔌 Environment (high)               | The app, a service or the browser could not be reached.<br><sub>AggregateError: apiRequestContext.get: connect ECONNREFUSED ::1:3999</sub>                     | Check that QuickPizza is running (`npm run app:up`) and the browsers are installed.                 |
| T4  | catalog: doughs list loads<br>`demo.spec.ts:17` (default)               | 🔌 Environment (high)               | The app, a service or the browser could not be reached.<br><sub>AggregateError: apiRequestContext.get: connect ECONNREFUSED ::1:3999</sub>                     | Check that QuickPizza is running (`npm run app:up`) and the browsers are installed.                 |
| T1  | ratings: listing ratings needs no sign-in<br>`demo.spec.ts:4` (default) | 🐞 Product bug (candidate) (medium) | An assertion fails the same way on every attempt, so the app answer is stable but wrong.<br><sub>Error: GET /api/ratings · Expected: 200 · Received: 401</sub> | Reproduce by hand; if the expectation is right, open an app bug and mark the test with test.fail(). |
| T8  | pizza: a fixed known issue<br>`demo.spec.ts:43` (default)               | ✅ Known issue fixed? (high)        | Marked test.fail() for #99, but it passed.                                                                                                                     | Check whether #99 is fixed; if so remove test.fail() and close the issue.                           |
| T6  | home: open the deals page<br>`demo.spec.ts:28` (default)                | 🔎 Selector or UI change (medium)   | An element never appeared: the UI changed, the locator is outdated, or the page broke.<br><sub>TimeoutError: locator.click: Timeout 3000ms exceeded.</sub>     | Open the trace and screenshot; update the page object or report a UI bug.                           |
| T9  | users: helper crashes<br>`demo.spec.ts:49` (default)                    | 🧩 Test code (high)                 | A JavaScript error in test or framework code, not an assertion.<br><sub>TypeError: Cannot read properties of undefined (reading 'name')</sub>                  | Fix the code at the reported line; the app was not checked at all.                                  |
| T5  | users: register a fixed user<br>`demo.spec.ts:21` (default)             | 🗃️ Test data (high)                 | The data the test relies on already exists or is missing.<br><sub>Error: {"error":"username already taken"} · Expected: 201 · Received: 400</sub>              | Create unique data per test (`buildUser()`), or re-run the setup project.                           |
| T2  | home: recommendation appears<br>`demo.spec.ts:9` (default)              | 🎲 Flaky (high)                     | Failed, then passed on retry with no code change.<br><sub>Error: first attempt loses a race · Expected: > 0 · Received: 0</sub>                                | Run `--repeat-each=10` on this test; look for a missing wait on a visible outcome.                  |

### Known issues still reproducing

- pizza: all tools excluded returns a client error (`demo.spec.ts:33`): #3

<sub>Categories come from rules in `tools/triage/classify.ts`. Run `npm run triage -- --ai` locally for a second opinion from Claude.</sub>
