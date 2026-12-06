# Tests

All suites run against a live server, so a throwaway database is needed. None of them touch
SMTP, Stripe or OpenAI: when those are not configured the server logs what it would have sent.

## Start a server for testing

```bash
# Postgres (any local instance works)
export DATABASE_URL="postgresql://flightclaim:flightclaim@localhost:5432/flightclaim"
npx drizzle-kit push --force

# Rate limiting off (only honoured outside production), one admin address allowed to self-promote
NODE_ENV=development RATE_LIMIT_OFF=1 ADMIN_EMAILS=admin@test.local PORT=5000 \
  npx tsx server/index.ts > server.log 2>&1 &
```

Reset between runs (the browser journey creates the admin account itself, so it needs a clean
`users` table):

```sql
truncate claims, claim_events, consent_records, auth_tokens, sessions, users, flight_cases;
```

## Suites

| Command | What it covers | Needs |
| --- | --- | --- |
| `npm run test:unit` | Pure-function checks on the shared rules (fee after kit credit) | nothing, no server |
| `SERVER_LOG=server.log npm run test:api` | 48 API checks: rebuttal letters, airline claim page, FR/EN claims, triage amounts and gates, one-year limit, kit and mandate tokens, PDFs, register / reset password / login, admin setup, status changes, reminders, public tracker privacy | the server log (reads the reset link from it) |
| `npm run test:a11y` | axe-core WCAG 2.1 AA on every page: public pages in EN and FR, tracker with a result, claim form step 2, kit and mandate pages, passenger account, team dashboard and claim page | Chromium |
| `OUT=./shots npm run test:journey` | Passenger and team journeys end to end with a screenshot per step, findings in `shots/findings.txt` | Chromium, clean database |
| `OUT=./shots npm run test:visual` | Light/dark, EN/FR, desktop/mobile screenshots of the public pages, legal pages and the tracker | Chromium |

Chromium: the scripts use `CHROMIUM_PATH` when set, else the Playwright browser pre-installed
at `/opt/pw-browsers/chromium`, else playwright-core's own download
(`npx playwright-core install chromium`).

CI (`.github/workflows/ci.yml`) runs typecheck, build, schema push and the API suite against the
production bundle on every push. The browser suites are run locally before a release; their
screenshots are what the reports in `docs/` show.
