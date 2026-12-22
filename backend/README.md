# Backend

REST API for the Candidate Meeting Scheduler: Express, TypeScript, Prisma 7 and PostgreSQL 18.
The full behaviour is in [`docs/SPEC.md`](../docs/SPEC.md) and the contract in [`docs/openapi.yaml`](../docs/openapi.yaml).

## Requirements

- Node.js 24 or later (tested with 24.24.0)
- Docker, for PostgreSQL 18 on port 5433

## Run locally

Run the database in Docker and the backend on your machine. From `backend/`:

```bash
docker compose -f ../docker-compose.yml up -d db
cp .env.example .env
npm ci
npm run dev
```

The API listens on `http://localhost:3000/api`. Check it with:

```bash
curl http://localhost:3000/api/health    # {"status":"ok"}
```

When the server starts, it waits for the database (5 tries, 2 seconds apart), applies pending migrations and seeds the demo data, so there is no separate migrate or seed step. To run them on their own, use `npm run db:deploy` and `npm run db:seed`.

npm 11 may warn that the install scripts of `argon2`, `esbuild` and Prisma were not run. You do not need to approve them: every command here was tested without them.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Starts the server from `src/` and restarts it when a file changes. Reads `.env`. |
| `npm run build` | Compiles to `dist/`. |
| `npm start` | Runs `dist/server.js`. Reads variables from the environment only, not from `.env`. The Docker image uses this. |
| `npm run typecheck` | Checks types without writing files. |
| `npm run lint` | Runs ESLint. Reports problems and changes no files. |
| `npm test` | Runs every test against the `meetings_test` database. See [Tests](#tests). |
| `npm run db:deploy` | Applies pending migrations. |
| `npm run db:seed` | Writes the demo accounts and sample data. Safe to run again. |
| `npm run db:migrate` | Creates a migration from changes in `prisma/schema.prisma` and applies it. Add `-- --create-only` to edit the SQL first. Development only. |
| `npm run db:generate` | Generates the Prisma client into `src/generated/`. `npm ci` already does this. |

## Environment variables

`.env.example` has working values for local use. Set real ones when deploying.

| Variable | Required | Default | Meaning |
|---|---|---|---|
| `DATABASE_URL` | Yes | – | PostgreSQL connection. `.env.example` points to the Compose database. |
| `JWT_SECRET` | Yes | – | Signs the session token. At least 32 characters. |
| `SEED_USER_PASSWORD` | Yes | – | Password of every demo account. 8–16 characters with upper case, lower case, a number and a symbol. |
| `PORT` | No | `3000` | HTTP port. |
| `NODE_ENV` | No | `development` | `development`, `test` or `production`. |
| `TRUST_PROXY` | No | `0` | Number of proxies in front of the backend, used to find the client IP for the rate limit. |
| `COOKIE_SECURE` | No | `true` | Marks the session cookie `Secure`. `.env.example` sets `false` because Safari does not keep `Secure` cookies on `http://localhost`. |
| `TEST_DATABASE_URL` | No | `postgresql://meetings:meetings@localhost:5433/meetings_test` | Database for `npm test`. Its name must end with `_test`. |

If a required variable is missing or wrong, the server stops at once and names the variable without showing its value.

## Demo accounts

Every account uses the password in `SEED_USER_PASSWORD`, which is `Interview#2026` in `.env.example` and in Docker Compose. All data is made up.

| Email | Role | Status |
|---|---|---|
| `recruiter@example.com` | Recruiter | Active |
| `dan@example.com` | Interviewer | Active |
| `mia@example.com` | Interviewer | Active |
| `ploy@example.com` | Interviewer | Active |
| `nok@example.com` | Interviewer | Pending: login answers 403 until a recruiter approves the account on the Team page |

Each start restores the role, status and password of these five accounts. The sample data (10 candidates, 25 meetings with notes and feedback, dated around the current day) is written only when the database has no candidates yet, so it never duplicates or overwrites your changes.

## API

Every path starts with `/api` and uses JSON. Login sets a session cookie (`HttpOnly`, 8 hours). Every endpoint needs a session and answers 401 without one, except register, login, logout, me and health. `GET /auth/me` answers `{ "user": null, "permissions": [] }` when the session is missing or no longer works. Permissions come from the role table in SPEC section 5.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Meetings | `GET /meetings`, `POST /meetings`, `GET /meetings/:id`, `PATCH /meetings/:id`, `POST /meetings/:id/cancel`, `DELETE /meetings/:id` |
| Meeting details | `GET /meetings/:id/activity`, `GET /meetings/:id/ics`, `POST /meetings/:id/feedback` |
| Calendar | `GET /calendar?from=&to=` (meetings of the current user, at most 45 days) |
| Candidates | `GET /candidates?q=`, `GET /candidates/:id`, `PATCH /candidates/:id`, `PUT /candidates/:id/notes`, `PUT /candidates/:id/outcome` |
| People | `GET /interviewers`, `GET /users`, `PATCH /users/:id` |
| Health | `GET /health` (503 when the database does not answer) |

Every error has the same shape. `details` appears on validation and overlap errors:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Please check the form.",
  "details": [{ "field": "endAt", "message": "End time must be after start time." }] } }
```

- Login and register each allow 10 requests per minute per IP. Beyond that they answer 429 `RATE_LIMITED` with `RateLimit-*` headers.
- Times must include a time zone (`Z` or `+07:00`) and come back in UTC.
- When a request breaks several rules, only the first is reported, in the order given in SPEC section 5.

Fields, status codes and error codes: [`docs/openapi.yaml`](../docs/openapi.yaml) and SPEC section 8.

## Tests

```bash
docker compose -f ../docker-compose.yml up -d db
npm test
```

- Integration tests with Vitest and Supertest against real PostgreSQL. Prisma is never mocked.
- The tests create and migrate `meetings_test` by themselves and empty it between tests. They refuse any database whose name does not end with `_test`, and test files run one at a time because they share it.
- Covered: rules R1–R14 (each test names its rule, such as `R3: …`), permission checks for both roles, bookings sent at the same moment against both overlap constraints, deadlock retries, and the seed.

## Project structure

```text
backend/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/       SQL, including the hand-written overlap constraints
│  └─ seed.ts           entry point of npm run db:seed
├─ src/
│  ├─ modules/          auth, users, meetings, candidates
│  │                    routes.ts (HTTP), schema.ts (Zod), service.ts (rules and Prisma), types.ts
│  ├─ middleware/       auth and permissions, error handler, rate limit
│  ├─ lib/              env, Prisma client, errors, permissions table, transactions
│  ├─ seed.ts, sample-data.ts
│  ├─ app.ts            builds the Express app without listening, so tests can use it
│  └─ server.ts         waits for the database, migrates, seeds, listens
├─ tests/               same paths as src/
└─ Dockerfile
```

## Notes

- **Overlaps are blocked in the database.** R3 and R8 use the exclusion constraints `meetings_no_overlap` and `interviewers_no_overlap`, written by hand in the first migration, so two bookings at the same moment cannot both succeed. Prisma does not know about them. When you add a migration, use `npm run db:migrate -- --create-only` and read the SQL before applying it.
- **Prisma is pinned to 7.10.1.** `prisma`, `@prisma/client` and `@prisma/adapter-pg` must stay on the same exact version. Do not install `@latest`: for `prisma` it is 8.0.0-rc. Prisma 7 no longer reads `.env` by itself, so `prisma.config.ts` loads it.
- **TypeScript is pinned to 6.0** because `typescript-eslint` does not support TypeScript 7 yet.
- **`npm audit` reports 4 high findings, all through the Prisma CLI.** Three come from `effect`, which it uses to read `prisma.config.ts`, and request data never reaches it. One comes from `mysql2`, which it carries for MySQL, and this app uses PostgreSQL only. The only fix npm offers is going back to Prisma 6.
- **Node 24.15.0 on Windows** crashed at random during the tests (exit code `3221226505`). 24.24.0 runs them reliably.
- All times are stored as `timestamptz` in UTC.
