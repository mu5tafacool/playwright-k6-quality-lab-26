# QuickPizza API tests in Python

The same QuickPizza API as the Playwright suite in `tests/api`, tested with **pytest**. Two
languages, one test design: fixtures for users and sessions, a thin client with no assertions,
and unique data per test.

What is different here, and why:

- **Contract checks with pydantic.** Responses are validated against models in
  `src/quickpizza_api/models.py`. Strict models fail on unknown fields, so API drift is noticed.
- **Parallel by default** with `pytest-xdist` (`-n auto`): every test creates its own user.
- **Known bugs fail loudly when fixed.** `xfail_strict = true`: the known-issue test for
  [issue #3](https://github.com/mu5tafacool/playwright-k6-quality-lab-26/issues/3) must keep
  failing; if the app is fixed, the run goes red until the mark is removed.
- **Strict tooling.** ruff (lint and format) and mypy in strict mode, in CI and locally.

## Run

Requires [uv](https://docs.astral.sh/uv/) and QuickPizza on `http://localhost:3333`
(`npm run app:up` in the repo root). uv installs the right Python by itself.

```bash
cd api-python
uv sync
uv run pytest -n auto
```

| Command                                               | What it does           |
| ----------------------------------------------------- | ---------------------- |
| `uv run pytest -n auto`                               | Full suite in parallel |
| `uv run pytest -m smoke`                              | Smoke tests only       |
| `uv run pytest -m "security and not known_issue"`     | Tags combined          |
| `uv run pytest -k ratings -v`                         | One area, verbose      |
| `uv run pytest --count 10 -k vegetarian`              | Flaky check            |
| `uv run ruff check . && uv run ruff format --check .` | Lint and format check  |
| `uv run mypy`                                         | Type check (strict)    |

Markers are the repo's shared tags: `tests/conftest.py` registers every tag in
[`../tags.json`](../tags.json), and `--strict-markers` rejects any other name. From the repo root
`npm run qa -- py --tag security` runs the same selection as `-m security`.

`BASE_URL` points the suite at another QuickPizza instance.
