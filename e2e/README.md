# E2E tests (Playwright + Cucumber/Gherkin)

Features are written in Gherkin (`e2e/features/**/*.feature`), step definitions live in `e2e/steps`, and
[playwright-bdd](https://vitalets.github.io/playwright-bdd) runs them with Playwright.

```bash
pnpm exec playwright install chromium   # once
pnpm e2e                                # starts the mock backend + the app, runs desktop + mobile
pnpm e2e:report                         # open the Playwright HTML report
# Cucumber report: cucumber-report/index.html
```

## Modes

| Mode | How | Backend |
| --- | --- | --- |
| mock (default) | `pnpm e2e` | `e2e/mock-backend/server.mjs`, a stateful in-memory stand-in for `backend-convetaruba` with seeded users (`customer@`, `vet@`, `admin@convet.test`, password `Passw0rd!`), pets, branch, services, appointments, records, reviews and notifications. Reset before every scenario. |
| live | `E2E_BASE_URL=https://convet-website.vercel.app pnpm e2e:live` | The real deployed backend. Scenarios tagged `@mock-only` are skipped; `@needs-login` ones need `E2E_CUSTOMER_EMAIL/PASSWORD`, `E2E_STAFF_*`, `E2E_ADMIN_*`. |

## Evidence

Every scenario records a **video**, a **screenshot per step** (attached to the report), a final screenshot and, on failure, a **trace**.
In CI everything is uploaded as the `e2e-evidence` artifact (`.github/workflows/e2e.yml`).

## Tags

`@public @auth @customer @staff @admin @api` area · `@smoke` · `@mobile` (also run on a phone viewport) ·
`@mock-only` (needs seeded data) · `@needs-login` · `@known-bug` (documents an application defect: the scenario is expected to
fail, and the run fails when it starts passing, as the signal to remove the tag).

