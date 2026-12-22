# Candidate Meeting Scheduler

An internal web app for an HR team to schedule interviews with candidates: book meetings, assign interviewers, collect feedback after each round and record the outcome. Built as a take-home assignment for a Senior Full Stack position.

**Live demo:** https://meeting-manager-ve73.onrender.com
The demo runs on free plans. After 15 minutes without use the server sleeps, so the first request can take about a minute. While it waits, the page shows "Waking up the server, this can take about a minute" and retries by itself for about a minute and a half. If the server is still not up by then, the page says "Couldn't load the page" and "We couldn't reach the server. Please try again.": press Try again. Saving is never retried by itself, so that nothing is saved twice: a save sent while the server sleeps can fail with the same message, and you send it again. Small parts of a page, the Interviewers and Candidate Name fields and the Activity list, only say what did not load, such as "Couldn't load interviewers", next to their own Try again button.

## Demo accounts

Every account uses the password `Interview#2026`. It is published on purpose so reviewers can sign in, and all data is made up.

| Email | Role | Notes |
|---|---|---|
| `recruiter@example.com` | Recruiter | Can do everything, including the Team page |
| `dan@example.com` | Interviewer | Reads every meeting and candidate, gives feedback on own meetings |
| `mia@example.com` | Interviewer | |
| `ploy@example.com` | Interviewer | |
| `nok@example.com` | Interviewer | Waiting for approval, so login is refused until a recruiter approves it on the Team page |

## Run it locally

You need Docker. From the repository root:

```bash
docker compose up --build
```

Open http://localhost:8080. On start the backend waits for the database, applies migrations and adds the sample data, so there is nothing else to run.

- Data is kept in the `db-data` volume and survives restarts. `docker compose down -v` removes it, and the next start seeds fresh sample data.
- PostgreSQL is published on `localhost:5433` only, so it does not clash with a local PostgreSQL.
- The values in `docker-compose.yml` are for local use. Set real secrets when deploying.

To run one side on its own, outside Docker Compose, see [`backend/README.md`](backend/README.md) and [`frontend/README.md`](frontend/README.md). The backend still needs PostgreSQL 18, which its README runs in Docker. The frontend can also run with no backend at all, on a mock API that follows the contract.

## Features

- **Meetings:** create, edit, cancel and delete, with title, notes, date, start and end time, status (Pending, Confirmed, Cancelled), meeting type and interviewers. The dashboard lists Upcoming and History, 10 per page, with search and filters kept in the URL.
- **No double booking:** a candidate, or any interviewer, cannot be in two meetings at the same time. The form shows which interviewers are busy before you save, saving reports a clash for the candidate, and the database refuses overlaps even when two bookings arrive at the same moment.
- **Candidates:** a summary page with every round, feedback with a rating, each user's own interview notes, the outcome (In progress, Passed, Rejected) and a history of changes to each meeting.
- **Accounts and roles:** people sign up, then a recruiter approves them and picks the role. Recruiters manage meetings and the team. Interviewers read every meeting and candidate, and give feedback on their own meetings. Only recruiters set the outcome of a candidate, and the candidate page shows it only to them.
- **Calendar:** download any upcoming meeting as an `.ics` file, and see your interviews by month on My Calendar.
- **Light and dark themes**, usable from 360 px wide phones to desktop, and by keyboard.

The [user guide](docs/USER_GUIDE.md) ([in Thai](docs/USER_GUIDE.th.md)) walks through every screen with pictures, in two parts: what the assignment asks for, and what was added.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, Ant Design 6, TanStack Query, React Router |
| Backend | Node.js 24, Express, TypeScript, Prisma 7, Zod, argon2, pino |
| Database | PostgreSQL 18 |
| Tests | Vitest, Supertest, React Testing Library, MSW, Playwright |
| Delivery | Docker Compose, GitHub Actions, Render, Neon |

## How it fits together

```text
Browser ── nginx (frontend container: the built app, /api forwarded) ── Express API ── PostgreSQL
```

The browser only ever talks to one origin, locally and online. Online, a Render Static Site serves the app and forwards `/api` to the backend, which runs the same Docker image as in Compose on Render, with the database on Neon.

The API contract is [`docs/openapi.yaml`](docs/openapi.yaml). The frontend generates its API types from it, and CI fails if the generated types drift from the contract.

## Design decisions

The brief left these open, so each was decided with a reason. The full list, in Thai, is in [`docs/SPEC.md`](docs/SPEC.md) section 1.

| Decision | Why |
|---|---|
| No guest access; people sign up and a recruiter approves them | The site is public but the data is internal: candidates' names and interview times |
| Two roles, Recruiter and Interviewer; managers use Interviewer | HR books the meetings; senior developers and managers do the same job here, interview and give feedback |
| Interviewers can read every meeting and candidate, but give feedback only on their own | An internal team needs earlier rounds to avoid asking the same questions |
| Overlaps blocked for the candidate and every interviewer | One person cannot attend two meetings at once; different people can meet at the same time |
| Overlaps enforced by PostgreSQL exclusion constraints, not only in code | Two requests checked at the same moment would otherwise both pass |
| A cancelled meeting cannot be restored or edited | Keeps the history clear; book a new meeting instead |
| Interviewers are optional and can be several | HR often books the candidate before knowing who will interview |
| Candidate email is required and unique | It is how HR contacts candidates and tells apart people with the same name |
| Candidates have an outcome; a closed candidate takes no new meetings until reopened | Several rounds need a conclusion |
| Delete is permanent, Cancel keeps the record | Use Cancel when the history matters |
| Session in an `HttpOnly` cookie (8 hours); role and status read from the database on every request | Scripts cannot read the token, and a role change or disabled account applies at once |
| Passwords hashed with Argon2id; login and sign up limited to 10 tries a minute per IP | OWASP's first choice, and a brake on guessing |
| Times stored in UTC, shown in the browser's time zone with its name | People in different time zones see the same meeting correctly |
| The app's own logo where the wireframe asks for a company logo | None was given, and a real company's logo needs its permission |
| Interview notes: one per person for each candidate, where the wireframe has one text area | Several people write about the same candidate. With one box, a save would overwrite someone else's text, and nobody could tell who wrote what |

## Tests and CI

- **Backend:** integration tests against a real PostgreSQL database, with no mocked Prisma. They cover every endpoint, the rules R1–R14 (each test is named after its rule), permissions for both roles, and bookings sent at the same moment.
- **Frontend:** component tests with React Testing Library and MSW answering from the contract. They cover forms, password rules, error messages, expired sessions, and buttons by meeting status and role.
- **End to end:** Playwright, against the whole app as Docker Compose runs it: sign up and approval, booking a meeting through to deleting it (also on a 360px phone in the dark theme), an interviewer giving feedback, and every page at 360, 768 and 1280px in both themes. Each run writes one Excel report that shows a screenshot of every step and every layout check beside its row, and lists what was not tested and why. The report of a full run on commit `84f9545`, after which only documents changed, is [`docs/e2e/e2e-report-2026-12-22-1150.xlsx`](docs/e2e/e2e-report-2026-12-22-1150.xlsx). CI runs them again on every push. To run them, see [`frontend/README.md`](frontend/README.md#end-to-end-tests).
- **CI** (GitHub Actions, on every pull request and every push to `main`): lint, typecheck, test and build for each side, a check that the API types match the contract, then the whole stack is built with Compose, checked through nginx and put through the end-to-end tests, whose report and screenshots are kept for 14 days. Render deploys only after CI passes on `main`: a last job calls the deploy hook of both services with the commit CI tested. Auto-Deploy is off on Render, because its "After CI Checks Pass" setting stopped starting deploys.

## Limitations

- A meeting starts and ends on the same day, because the form has one date field.
- A meeting cannot start in the past: the app is for booking ahead, so a past time is most likely a wrong date. An interview that already happened cannot be added afterwards.
- Delete removes a meeting for good, with its feedback and activity, and leaves no record of who deleted it. Cancel keeps a meeting and its history.
- No email is sent: no notifications, email verification or password reset. The `.ics` file stands in for invitations, and a recruiter must know whom they approve.
- Logout clears the cookie but does not revoke a token copied before.
- Sign up tells whether an email already has an account, because there is no email to say it privately. Login does not.
- The limit of tries per IP holds for requests through the site. On Render the backend also has an address of its own, and a caller who uses it directly could fake their IP to get around the limit.
- Two interviewers with the same name are told apart by email in the list and on the Remove button, but the chosen ones show only the name, and the busy message from the API names them only by name.
- On the free plan the backend sleeps when idle (see the live demo note above).
- `npm audit` reports 4 high findings in the backend, all through the Prisma CLI. Three come from `effect`, which it uses to read its config, and request data never reaches it. One comes from `mysql2`, which it carries for MySQL, and this app uses PostgreSQL only. The only fix offered is going back to Prisma 6.

## What's next

| Item | Plan |
|---|---|
| Password reset and email verification | Single-use links that expire quickly, storing only a hash of the token; a reliable email service first |
| Company sign-in (Google or SSO) | An extra way to log in, limited to the company domain, keeping the same roles |
| Notifications when a meeting is booked, moved or cancelled | Queue the email in the same transaction as the meeting, and send it separately so a mail outage never fails a booking |
| Google Calendar and meeting links | Use real free time from each person's calendar |
| Password rules from NIST SP 800-63B, and MFA | Favour length over character types, and check against leaked passwords |
| One candidate applying for several positions | Separate applications from candidates and attach meetings to applications |
| Interview rounds as data | A round field with labels and a filter, once the team defines what a round is |
| Performance work driven by measurement | Profile first, then memoise or split code where it is actually slow |
| Safer migrations on real data | Test new migrations against a copy of real data in CI, back up first, run migrations as a deploy step |
| A candidates page | Search, filter by position and outcome, pagination, and a trigram index if search gets slow |
| An audit log kept apart from meetings | Record who created, changed, cancelled or deleted what, and when, in a table a delete does not reach, so a deleted meeting leaves a trace; purge it after a set time under the data protection policy |

## How this was built

I built this with AI coding agents (Claude Code), set up the way a small team works:

- **Three agents, one repository.** A lead agent owned the spec, the API contract, Docker Compose, CI and putting the parts together. A backend agent and a frontend agent could each change only their own folder. Their instructions are part of the repository: [`CLAUDE.md`](CLAUDE.md) for the shared rules, [`LEAD.md`](LEAD.md), [`backend/CLAUDE.md`](backend/CLAUDE.md) and [`frontend/CLAUDE.md`](frontend/CLAUDE.md).
- **Spec before code.** Each behaviour was written into `docs/SPEC.md` and `docs/openapi.yaml` first. When code and spec disagreed, the spec was settled first and both sides followed.
- **Tests before code.** Each rule got a test that was seen failing before the code that makes it pass.
- **Independent review.** After each piece of work, a fresh agent that had not seen the conversation checked the code against the spec. Its report is kept word for word in `backend/audits/`, `frontend/audits/` and `docs/audits/`, followed by what was fixed and why. Reviews repeated until nothing blocking was left.
- **A person decides.** I made the product and design decisions, tried the app as it grew, and approved every commit. The agents could not commit on their own.

## Documents

- [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md): how to use the app, split into what the assignment asks for and what was added ([in Thai](docs/USER_GUIDE.th.md))
- [`docs/SPEC.md`](docs/SPEC.md): the specification, in Thai
- [`docs/openapi.yaml`](docs/openapi.yaml): the API contract
- [`docs/wireframes/`](docs/wireframes) and [`docs/design/`](docs/design): screens, light and dark
- [Figma file](https://www.figma.com/design/SAuA2mQM0XB2MH1XbNmFNr/Candidate-Meeting-Scheduler): the same screens as `docs/design/`, light and dark, with text you can edit
- [`docs/e2e/`](docs/e2e): the Excel report of a full end-to-end run on commit `84f9545`, with a screenshot of every step
- [`backend/README.md`](backend/README.md): running the backend on its own, scripts, environment variables and API summary
- [`frontend/README.md`](frontend/README.md): running the frontend on its own or on a mock API, scripts, project structure and how to run each kind of test
