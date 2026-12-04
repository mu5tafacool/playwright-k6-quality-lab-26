## What

<!-- What changes in this PR? Keep it to a few bullet points. -->

## Why

<!-- The problem or goal behind the change. Link an issue if there is one: Refs #N / Closes #N -->

## How to verify

<!-- Commands a reviewer can run, and what they should see. -->

- [ ] `npm run typecheck`
- [ ] `npm run format:check`
- [ ] `npx playwright test`

## Checklist

- [ ] Tests added or updated for the change
- [ ] No hard waits (`waitForTimeout`) or `networkidle`; assertions are web-first
- [ ] New locators live in a page object or component, not in the spec
- [ ] Ran locally with `--repeat-each=10` when touching timing-sensitive code
- [ ] No secrets, tokens or personal data in code, logs or screenshots
- [ ] Labels set (`tests`, `api`, `ci`, `known-issue`, ...)
