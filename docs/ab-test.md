# A/B test in the QuickPizza app

An A/B test shows two versions of a screen to two random groups and compares what they do. This one
lives in our own [Expo app](../apps/quickpizza-mobile/README.md) and exists to be **tested**: it has
no real users, so it never says which version is better.

| Question            | Answer                                                                          |
| ------------------- | ------------------------------------------------------------------------------- |
| What is the idea?   | Quick choices may help users get a pizza they like, so more of them rate it     |
| What does A show?   | One button: "Recommend a pizza"                                                 |
| What does B show?   | The same button with "Vegetarian" and "Light" (at most 500 calories) above it   |
| What is measured?   | Of the users who got a pizza, how many rated at least one                       |
| What does QA check? | The right version for the right user, every step saved once, and nothing breaks |

## How it works

```mermaid
flowchart LR
  L[Sign in] --> Q{Variant from<br/>the A/B server?}
  Q -->|A| A[One button]
  Q -->|B| B[Quick choices]
  Q -->|error or no answer in 2 s| N[One button,<br/>not in the experiment]
  A --> E[Events with<br/>user and variant]
  B --> E
```

- **The group comes from the name.** The server turns the username into a number: even is A, odd is
  B. The same name always gets the same group, and nothing has to be saved for that.
- **Three events:** `variant_shown` (every time the app opens), `pizza_recommended`, `pizza_rated`.
  The result counts users, not events, so five ratings by one user count once.
- **The app never depends on the experiment.** Without a variant the user sees A but sends no events,
  because such users would make A's result wrong. Events are sent without waiting for an answer.

## Scenarios on Android and iOS

`mobile/tests/quickpizza/experiment.e2e.ts`

| #   | Why                                       | Scenario                         | Expected                              |
| --- | ----------------------------------------- | -------------------------------- | ------------------------------------- |
| 1   | A is today's screen and must not change   | A user of group A signs in       | One button                            |
| 2   | B must reach the right users              | A user of group B signs in       | "Vegetarian" and "Light" as well      |
| 3   | A changing screen would mix the results   | A user of B restarts the app     | Still B                               |
| 4   | A button must work, not only be there     | A user of B taps a quick choice  | A vegetarian pizza / 500 calories max |
| 5   | A lost or double event changes the result | A user of A gets and rates one   | Three events, once each, all with A   |
| 6   | The same risk in B                        | A user of B does the same        | Three events, once each, all with B   |
| 7   | A broken experiment must not break users  | The server fails for a user of B | A is shown, no events                 |
| 8   | Users must not wait for an experiment     | The server is too slow           | A is shown after 2 s, no events       |
| 9   | A failed event must not stop the user     | Saving events fails              | The rating is saved in QuickPizza     |

A test picks its group by picking a username of that group. In 7 to 9 the server fails for that one
user only, so tests do not disturb each other.

## Scenarios without a phone

`tests/tools/ab-server.spec.ts`

| #   | Why                                | Scenario                      | Expected                 |
| --- | ---------------------------------- | ----------------------------- | ------------------------ |
| 10  | Scenario 3 depends on it           | The same name asks 100 times  | Always the same group    |
| 11  | Uneven groups can mislead          | 10,000 names                  | About half in each group |
| 12  | Wrong data must not reach a result | An event with a missing field | Refused and not saved    |

## Run it

The Appium run starts the A/B server itself. Build the app first (see its README), then:

```bash
npm run test:quickpizza:android -- --spec experiment
npm run test:quickpizza:ios -- --spec experiment
npx playwright test --project=tools ab-server     # scenarios 10 to 12
```

To try the app by hand, start the server with `npm run ab:server`. It prints the addresses for a
user's variant and for the results. Stop it before an Appium run, which needs the same port (3334).

## What a real experiment adds

- **Enough users, decided before the start**, and a statistical test at the end. A difference between
  a few users is chance.
- **A random user id** instead of the username, and the user's consent where the law asks for it.
- **Events in a database.** Here they are in memory and gone when the server stops.
