# Frontend

Web app for the Candidate Meeting Scheduler: React 19, TypeScript, Vite, Ant Design 6, TanStack Query and React Router.
The full behaviour is in [`docs/SPEC.md`](../docs/SPEC.md) and the contract in [`docs/openapi.yaml`](../docs/openapi.yaml).

## Requirements

- Node.js 22 (22.22.2 or later), 24 (24.15.0 or later), or 26 and later (tested with 24.24.0)
- For `npm run dev`: the backend on port 3000 (see [`backend/README.md`](../backend/README.md))
- For the end-to-end tests: Docker, and Chromium from Playwright or Google Chrome

## Run locally

From `frontend/`:

```bash
npm ci
npm run dev        # http://localhost:5173, with /api sent to the backend on port 3000
npm run dev:mock   # http://localhost:5173, with a mock API in the browser and no backend
```

`dev:mock` answers the API with Mock Service Worker, following `docs/openapi.yaml`, including its errors. It has the same demo accounts as the backend, with the same password, `Interview#2026`. Its data is kept in memory, so it starts again when the page reloads. The mock is never part of `npm run build`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Starts Vite on port 5173 and sends `/api` to `http://localhost:3000`. |
| `npm run dev:mock` | Starts Vite on port 5173 with the mock API. |
| `npm run api:types` | Writes `src/api/schema.d.ts` from `../docs/openapi.yaml`. |
| `npm run typecheck` | Checks the types of the app, the tests and the end-to-end tests. |
| `npm run lint` | Runs ESLint. Reports problems and changes no files. |
| `npm test` | Runs the unit and component tests. |
| `npm run build` | Checks the types of the app and builds it into `dist/`. |
| `npm run test:e2e` | Runs the end-to-end tests against the whole app in Docker Compose. See [End-to-end tests](#end-to-end-tests). |

## Types from the contract

The types of the API come from `docs/openapi.yaml` and are never written by hand. After the contract changes, run `npm run api:types` and commit `src/api/schema.d.ts`. CI fails when that file does not match the contract. `src/api/types.ts` gives the schemas short names, such as `Meeting`.

## Project structure

```text
frontend/
├─ src/
│  ├─ pages/          one file per route, which only puts a page together
│  ├─ features/       auth, meetings, candidates, calendar, team: their components and hooks
│  ├─ components/     header, dialogs and states that pages share
│  ├─ api/            client, error codes and the types from the contract
│  ├─ mocks/          the mock API of dev:mock and of the tests
│  ├─ lib/            dates and times, and other helpers
│  └─ theme/          light and dark theme of Ant Design
├─ tests/             unit and component tests, at the same paths as src/
├─ e2e/               end-to-end tests, their helpers and the Excel report
├─ nginx/             nginx settings of the Docker image
└─ Dockerfile
```

## Tests

```bash
npm test
```

Vitest, React Testing Library and the mock API of `src/mocks/`. Tests find elements by role and label, as a user does, and run in the timezone `Asia/Bangkok` so that times read the same on every machine.

### End-to-end tests

Playwright runs the three paths of SPEC section 10, and every page at 360, 768 and 1280px in both themes, against the whole app as Docker Compose runs it.

1. From the root of the repository, start the app: `docker compose up --build -d`. It listens on `http://localhost:8080`.
2. Put the settings in the environment, or in `frontend/.env.e2e`, which git ignores:

   ```bash
   E2E_PASSWORD="<SEED_USER_PASSWORD of the app>"   # required. Keep the quotes: the password has a #, which starts a comment without them
   E2E_BASE_URL=http://localhost:8080              # optional, this is the default
   E2E_CHANNEL=chrome                             # optional, to use Google Chrome instead of the Chromium of Playwright
   ```

3. Without `E2E_CHANNEL`, install the browser once: `npx playwright install chromium`.
4. Run `npm run test:e2e`. It takes about 5 minutes, as one path waits for its meeting to start. Just before midnight it can take up to 8 minutes longer, as the meeting must start and end on one day.

- **The report** is `test-results/e2e/e2e-report-<date>-<time>.xlsx`, with the sheets Summary, Paths, Steps, Layout and Not tested. Each step and each layout check shows its picture beside its row, so the file alone is enough. Each picture is taken once its page has finished loading: a step or size whose page was still loading after 15 s failed. A step that failed shows the page as it failed, also when its test ran out of time. A row says None where there is no picture: a size that did not run, or a step or size whose picture could not be taken. The file keeps each picture at full size: drag a corner of one to make it larger. Only the last run is kept.
- **Only a full run passes.** A run with a file name, `-g` or `test.only` is reported as "Not a full run".
- **Data:** everything the tests make has `e2e-` and the run ID in its name or email. Afterwards the tests delete their meetings and disable their accounts. Accounts and candidates cannot be deleted through the API, so use a stack that you can throw away, and remove it with `docker compose down -v`.
- **Never run the end-to-end tests against a deployed site.** They refuse any host but `localhost` and `127.0.0.1`, and stop when the app is not served by nginx as in Docker Compose.

### Changing the tests and the report

- **A step in a path:** put what the user does in `step(page, action, expected, body)` of `e2e/support/step.ts`. `expected` is what SPEC says should happen. The step waits for the page to finish loading and takes its picture by itself. Open and close pages and contexts between steps, not inside one.
- **A new path:** add `e2e/<page>.spec.ts`, named after its page in `src/pages/`, such as `CalendarPage.tsx` → `calendar.spec.ts`. Start the test title with its ID, such as `E2E-5:`, and give it the `ROLE_NOTE` and `SPEC_NOTE` annotations of `e2e/support/notes.ts`. The `desktop` project of `playwright.config.ts` runs every `*.spec.ts`. To run it at 360px in the dark theme too, add the file to the `testMatch` of `phone-dark`. Then add it to `FULL_RUN` in `e2e/report/full-run.ts`, or no run counts as a full run.
- **A page for E2E-4:** add a case to `cases` in `e2e/layout.spec.ts`, signed out or as a recruiter: its ID, page, path, heading, and `then` for what the user does first, such as choosing a tab. Raise `LAYOUT_PAGES` in `e2e/report/full-run.ts` to match.
- **What was not tested:** add an item to `NOT_TESTED` in `e2e/report/not-tested.ts`, with the reason and who checks it instead.
- **The text or the columns of the report:** change `reportSheets` and the row types in `e2e/report/template.ts`. `e2e/report/xlsx.ts` only writes the file: leave it alone unless the file format itself must change.
- **Check without Docker Compose:** `npm run typecheck`, `npx vitest run tests/e2e/` and `npx playwright test --list`. A unit test compares `FULL_RUN` with what `--list` finds.

## Notes

- The session is an `HttpOnly` cookie. The app keeps only the chosen theme in `localStorage`, under `theme`, and sets it before React starts so that the page does not flash.
- The app always calls the API at `/api`. In the Docker image, nginx serves `dist/` and sends `/api` to `API_UPSTREAM` (default `http://backend:3000`). It listens on `PORT` (default `8080`).
