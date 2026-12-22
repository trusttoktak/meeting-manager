# User Guide

**English** · [ภาษาไทย](USER_GUIDE.th.md)

Candidate Meeting Scheduler helps an HR team book interviews with candidates, assign interviewers, collect feedback after each round and record the outcome.

This guide has two parts:

- **[Part 1](#part-1-what-the-assignment-asks-for)** walks through every screen and feature the assignment asks for, in the order of its wireframes, and ends with a table that maps each requirement to where it is and what checks it.
- **[Part 2](#part-2-what-was-added)** covers what was added beyond the assignment, each with one line on why.

Every section is labelled **Assignment** or **Added**. Screens are from the app itself, on a desktop in the light theme unless the text says otherwise.

## Contents

- [Getting started](#getting-started)
- [Part 1: what the assignment asks for](#part-1-what-the-assignment-asks-for)
  - [1. Log in and log out](#1-log-in-and-log-out)
  - [2. Dashboard: upcoming meetings](#2-dashboard-upcoming-meetings)
  - [3. Schedule a new meeting](#3-schedule-a-new-meeting)
  - [4. Candidate summary](#4-candidate-summary)
  - [5. Edit, cancel and delete a meeting](#5-edit-cancel-and-delete-a-meeting)
  - [6. Add feedback](#6-add-feedback)
  - [Requirements at a glance](#requirements-at-a-glance)
- [Part 2: what was added](#part-2-what-was-added)
- [Limitations](#limitations)

## Getting started

**Open the app** at https://meeting-manager-ve73.onrender.com, or run it on your own machine with `docker compose up --build` and open http://localhost:8080 (see the [README](../README.md#run-it-locally)). The online demo sleeps after 15 minutes without use, so the first page can take about a minute. While it waits, the page says "Waking up the server, this can take about a minute" and keeps trying by itself for about a minute and a half. If the server is still not up by then, the page says "Couldn't load the page" and "We couldn't reach the server. Please try again.": press **Try again**. Saving is never retried by itself, so that nothing is saved twice: a save sent while the server sleeps can fail with the same message, and you send it again. Small parts of a page, the **Interviewers** and **Candidate Name** fields and the **Activity** list, only say what did not load, such as "Couldn't load interviewers", next to their own **Try again** button.

**Sign in** with one of the demo accounts. They all use the password `Interview#2026`, published on purpose, and all data is made up.

| Email | Role | Try this |
|---|---|---|
| `recruiter@example.com` | Recruiter | Everything in this guide |
| `dan@example.com` | Interviewer | What an interviewer sees, and giving feedback |
| `nok@example.com` | Interviewer, waiting for approval | Login is refused until a recruiter approves Nok on the Team page |

**Two roles.** A **Recruiter** (HR) books, edits, cancels and deletes meetings, manages candidates and runs the Team page. An **Interviewer** (developers and managers) can read every meeting and candidate, writes their own interview notes, and gives feedback on the meetings they interview in. The full list is in [Roles are enforced by the server](#roles-are-enforced-by-the-server).

**Sample data.** Ten candidates, Alice to Jack, with meetings spread over the weeks around the day the data was created. Carol has passed, David was rejected, and the rest are in progress.

---

## Part 1: what the assignment asks for

### 1. Log in and log out

**Assignment** · *"Company logo + title 'Candidate Meeting Scheduler', email + password inputs, 'Login' button."*

![Login page](guide/01-login.png)

The assignment asks for a company logo but gives none, so the app uses its own: a calendar with a tick. It is on this page, at the top of every page and on the browser tab.

1. Open the app. Any page you open before logging in takes you to the login page.
2. Enter your email and password, then select **Login**. **Show** shows or hides the password.
3. After login you always land on the dashboard.
4. To log out, select **Logout** at the top right. On a phone it is inside the ☰ menu.

What you may see:

- "Incorrect email or password", whether the email is unknown or the password is wrong, so the page does not reveal who has an account.
- "Your account is waiting for approval." or "Your account has been disabled." when the password is right but a recruiter has not let the account in.
- "Your session has expired" on the login page, if you were logged in for more than 8 hours.

The wireframe's optional **Continue as Guest** is left out on purpose: the site is public, and a guest would see candidates' names and interview times.

### 2. Dashboard: upcoming meetings

**Assignment** · *"Header 'Upcoming Meetings'. Card list of current meetings: candidate name + role applied, date + time, status, 'View Details'."* · *"View a list of meetings (with pagination or infinite scroll)."*

![Dashboard with the Upcoming tab](guide/02-dashboard.png)

Each card shows:

- The candidate and the position, such as **Alice – Software Engineer**. If the meeting has its own title, such as "Round 2 – System design", it appears on the line below.
- The date and time, such as **Dec 20, 2026 · 10:00 AM – 11:00 AM**, with the meeting type.
- The status, **Pending** or **Confirmed**.
- The interviewers, or "No interviewer yet".
- **View Details**, which opens the candidate's summary page.

Meetings are listed 10 per page, the nearest first. Below the list, **‹ Prev** and **Next ›** turn the pages, with "Page 1 of 2" between them.

To find a meeting:

- **Search candidate or title** matches the candidate's name or the meeting title as you type.
- **Status** shows only Pending, Confirmed or Cancelled meetings. A cancelled meeting moves to **History**, so Cancelled finds nothing under **Upcoming**.
- **My interviews only** shows only meetings you interview in. It starts on for interviewers and off for recruiters.
- The **History** tab, headed "Meeting History", lists meetings that have ended or were cancelled, the latest first. Ended meetings carry a grey **Ended** label.

The tab, search, filters and page number are kept in the address, so refreshing the page or sharing the link shows the same list.

### 3. Schedule a new meeting

**Assignment** · *"Header 'Schedule a New Meeting'. Candidate Name (autocomplete or free text), Position, date picker, time picker (start & end), meeting type (Onsite / Online [Zoom, Google Meet]), notes, 'Book Meeting'."* · *"A user can add a new meeting (title, description, due date, status)."*

![Booking form](guide/03-booking.png)

Recruiters only. On the dashboard, select **Schedule Meeting**.

1. **Candidate Name.** Type a name or an email. Pick an existing candidate from the list, which shows each one's email and position, or keep typing to add a new candidate. Under the field: "Pick someone from the list, or type a new name to add them."
2. **Candidate Email** and **Position** are filled in and locked when you pick an existing candidate. For a new candidate, enter both. Positions are Software Engineer, Backend Engineer, Frontend Engineer, Full Stack Engineer, QA Engineer and DevOps Engineer.
3. **Title** is optional. Left empty, it becomes "Name – Position".
4. **Date**, **Start** and **End.** Past dates and times cannot be picked, and End must be after Start. A meeting starts and ends on the same day.
5. **Meeting Type:** Onsite, Zoom or Google Meet.
6. **Status:** Pending or Confirmed.
7. **Interviewers** is optional, and you can pick several. See [Interviewers and no double booking](#interviewers-and-no-double-booking).
8. **Notes:** the agenda, the location or the meeting link.
9. Select **Book Meeting**. The app shows "Meeting booked" and opens the candidate's summary page.

How the assignment's meeting fields map to the form:

| Assignment field | In the form |
|---|---|
| title | **Title** (or the generated "Name – Position") |
| description | **Notes** |
| due date | **Date**, **Start** and **End** |
| status | **Status**: Pending or Confirmed. Cancelled is set by **Cancel Meeting**, so a cancellation is always deliberate |

If saving fails, nothing you typed is lost, and the message appears next to the field it is about.

### 4. Candidate summary

**Assignment** · *"Header: candidate profile (name + applied role). Meeting Info: upcoming meeting(s) date, time, status. Interview Notes. History: previous interviews / evaluations. Buttons: 'Edit Meeting', 'Cancel Meeting', 'Add Feedback'."*

![Candidate summary](guide/04-candidate.png)

Open it with **View Details** on a dashboard card.

- **Header:** the candidate's name, position and email. Select the email to write to them.
- **Meeting Info (n):** meetings that have not ended yet, with date, time, status, meeting type, interviewers and notes.
- **History (n):** meetings that have ended or were cancelled, each with its feedback.
- **Interview Notes:** see [Interview notes for each person](#interview-notes-for-each-person).

Meeting Info and History are two tabs rather than two sections one above the other, because a candidate with several rounds made the page very long. The page opens on Meeting Info when there is an upcoming meeting, and on History otherwise.

The buttons on each meeting depend on the meeting and on who you are:

| Button | Who sees it | When |
|---|---|---|
| **Edit Meeting** | Recruiter | The meeting is not cancelled |
| **Cancel Meeting** | Recruiter | The meeting is not cancelled and has not ended |
| **Add Feedback** | Recruiter, and the meeting's interviewers | The meeting has started and is not cancelled |
| **Delete** | Recruiter | Always |
| **Add to Calendar**, **Activity** | Everyone | See [Part 2](#part-2-what-was-added) |

### 5. Edit, cancel and delete a meeting

**Assignment** · *"A user can edit a meeting (change title, description, due date, status)."* · *"A user can delete a meeting."*

Recruiters only, from the candidate summary page.

- **Edit Meeting** opens the same form with the button **Save Changes**. Only the fields you changed are sent. The candidate cannot be changed here; use **Edit Candidate** on the summary page instead. If you try to leave with unsaved changes, the app asks "Leave without saving?".
- **Cancel Meeting** asks "Cancel this meeting?". The meeting moves to History as **Cancelled** and keeps its record, but can no longer be edited. To meet again, book a new meeting.
- **Delete** asks "Delete this meeting?". The meeting and its feedback are removed for good. The candidate stays.

![Cancel Meeting dialog](guide/05-cancel.png)

Use **Cancel** when the history matters, and **Delete** for a meeting booked by mistake.

### 6. Add feedback

**Assignment** · *"'Add Feedback'"* and *"History: previous interviews / evaluations."*

![Add Feedback dialog](guide/06-feedback.png)

Once a meeting has started, its interviewers and recruiters see **Add Feedback**.

1. Select **Add Feedback**.
2. Choose a **Rating** from 1 to 5 and write a **Comment**.
3. Select **Save Feedback**. The app shows "Feedback saved".

Feedback shows under the meeting as a score such as "4 / 5", with the comment, the writer's name and the date. Each interviewer can add their own, and feedback cannot be changed after it is saved, so the evaluation of each round stays as it was written.

### Requirements at a glance

Every item of the assignment, where it is, and what checks it. Backend tests run against a real PostgreSQL database; frontend tests render the screens against a mock of the API; the end-to-end tests (E2E-1 to E2E-4) drive a real browser against the whole stack in Docker. Test files are under [`backend/tests/`](../backend/tests), [`frontend/tests/`](../frontend/tests) and [`frontend/e2e/`](../frontend/e2e).

| Assignment | Where | Checked by |
|---|---|---|
| Add a meeting (title, description, due date, status) | [Schedule a new meeting](#3-schedule-a-new-meeting) | `routes.create.test.ts`, `NewMeetingPage.test.tsx`, E2E-2 |
| List meetings with pagination | [Dashboard](#2-dashboard-upcoming-meetings) | `routes.list.test.ts`, `DashboardPage.test.tsx` |
| Edit a meeting | [Edit](#5-edit-cancel-and-delete-a-meeting) | `routes.change.test.ts`, `EditMeetingPage.test.tsx`, E2E-2 |
| Delete a meeting | [Delete](#5-edit-cancel-and-delete-a-meeting) | `routes.change.test.ts`, `CandidatePage.dialogs.test.tsx`, E2E-2 |
| Meetings persist | PostgreSQL, in the `db-data` volume | Backend tests on a real database; restart the stack and the data is still there |
| React or Vue | React 19 with TypeScript | |
| Node.js with Express | Express with TypeScript | |
| REST API for CRUD | [`docs/openapi.yaml`](openapi.yaml) | Backend tests for every endpoint; CI fails if the frontend's API types drift from the contract |
| README with setup instructions | [README](../README.md#run-it-locally) | |
| Containerised frontend, backend and database | [`docker-compose.yml`](../docker-compose.yml) | CI builds the whole stack and runs E2E against it |
| Deployed | https://meeting-manager-ve73.onrender.com | Render deploys only after CI passes on `main` |
| Wireframe 1: Login / Logout | [Log in and log out](#1-log-in-and-log-out) | `LoginPage.test.tsx`, `auth/routes.test.ts`, E2E-1 |
| Wireframe 2: Dashboard | [Dashboard](#2-dashboard-upcoming-meetings) | `DashboardPage.test.tsx`, E2E-4 (layout) |
| Wireframe 3: Booking form | [Schedule a new meeting](#3-schedule-a-new-meeting) | `NewMeetingPage.test.tsx`, E2E-2 |
| Wireframe 4: Candidate summary | [Candidate summary](#4-candidate-summary) | `CandidatePage.test.tsx`, E2E-2, E2E-3 |
| Bonus: login / logout | Sessions in an `HttpOnly` cookie | `auth/routes.test.ts`, E2E-1 |
| Bonus: UI design | [`docs/design/`](design) (light and [dark](design/dark)) and [`docs/wireframes/`](wireframes) | E2E-4 checks every page at 360, 768 and 1280 px in both themes |
| Bonus: tests | Backend, frontend and end-to-end | CI runs them on every pull request and every push to `main` |
| Bonus: CI/CD | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | Lint, typecheck, tests, build, E2E, then deploy |
| Public repository with a clear commit history | This repository | Conventional Commits, one change per commit |

The end-to-end tests are:

- **E2E-1:** sign up, get approved by a recruiter, then log in.
- **E2E-2:** book a meeting, edit it, cancel it and delete it.
- **E2E-3:** an interviewer sees their meeting, saves it to a calendar and gives feedback once it starts.
- **E2E-4:** every page at three widths in both themes: no sideways scrolling, and text contrast of at least 4.5:1.

---

## Part 2: what was added

The assignment describes one person managing meetings. A real HR team has several people with different jobs, and interviews run over several rounds, so these were added. The reasons for each decision are in [`docs/SPEC.md`](SPEC.md) section 1 (in Thai) and summarised in the [README](../README.md#design-decisions).

### Sign up and approval

**Added** · *Why:* the site is public but the data is internal, so nobody gets in until a recruiter says so.

![Sign up with password rules](guide/07-signup.png)

1. On the login page, select **Sign up**.
2. Enter your name, email, a password and the password again. The rules under the password field tick off as you type: 8 to 16 characters, with an uppercase letter, a lowercase letter, a number and one of `! @ # $ % ^ & * _ - . ?`. Very common passwords such as `Password1!` are refused.
3. Select **Sign Up**. The page shows "Waiting for approval". You cannot log in yet.
4. A recruiter sees the number of people waiting on **Team** in the top bar, such as **Team (2)** with the demo data, where Nok is already waiting. They open it, pick a role and select **Approve**, or select **Reject**.
5. Now you can log in.

### Team page

**Added** · *Why:* recruiters need to let people in, change their job, and shut out people who leave.

![Team page](guide/08-team.png)

Recruiters only, from **Team** in the top bar. The number in brackets is how many people are waiting.

- **Waiting for approval:** pick Recruiter or Interviewer, then **Approve**, or **Reject**.
- **Members:** change a person's role, which applies at once, or **Disable** the account. A disabled account is logged out on its next request and can be turned back on with **Enable**.
- You cannot change your own role or disable yourself, so a recruiter cannot lock themselves out by mistake.

### Roles are enforced by the server

**Added** · *Why:* hiding a button is not security; the server must refuse too.

| | Recruiter | Interviewer |
|---|:---:|:---:|
| See every meeting and candidate | ✓ | ✓ |
| Write their own interview notes | ✓ | ✓ |
| Give feedback | Any meeting | Only meetings they interview in |
| Book, edit, cancel and delete meetings | ✓ | |
| Edit candidates and set the outcome | ✓ | |
| Team page | ✓ | |

The server checks every request against this table and reads the person's role and status from the database each time, so a role change or a disabled account applies at once, even to someone calling the API directly.

### Interviewers and no double booking

**Added** · *Why:* one person cannot attend two meetings at once, and finding out on the day is too late.

![Interviewers with Available and Busy](guide/09-busy.png)

- Each meeting can have several interviewers, or none yet, because HR often books the candidate before knowing who will interview.
- Once the date and times are filled in, each interviewer in the list shows **Available** or **Busy**. Busy people cannot be picked. While the app checks who is free, each one shows **Checking** and no one new can be picked.
- A candidate cannot have two meetings at the same time, and neither can an interviewer. The form shows which interviewers are busy before you save. When the candidate already has a meeting at that time, or someone else books an interviewer while you fill in the form, saving tells you who is busy, such as "Alice already has a meeting at this time." or "Dan is busy at this time."
- The database itself refuses overlapping meetings, so two bookings sent at the same moment cannot both get through.

### Candidates: email, details and several rounds

**Added** · *Why:* HR contacts candidates by email and needs to tell apart two people with the same name; and one interview is rarely the whole process.

- Every candidate has an email, and no two candidates can share one. If you type an email that already belongs to someone, the form says who it belongs to.
- **Edit Candidate** on the summary page changes the name, email or position.
- **Schedule Next Round** on the summary page opens the booking form with the candidate already picked. Name the round in the title, such as "Round 2 – System design", and it shows on the dashboard card.
- On the summary page, interviewers see the notes and feedback from earlier rounds, so they do not ask the same questions again.

### Outcome: in progress, passed or rejected

**Added** · *Why:* several rounds need a conclusion.

- The **Outcome** on the summary page is **In progress**, **Passed** or **Rejected**. Only recruiters see it there and set it.
- Passed and Rejected cannot be chosen while the candidate still has an upcoming meeting.
- A candidate with an outcome cannot get new meetings. In the booking form they still appear in the list, marked "Reopen to schedule", so nobody adds them again as a new candidate. Set the outcome back to In progress to book again.

### Interview notes for each person

**Added** · *Why:* the wireframe has one notes box, but several people interview the same candidate and should not overwrite each other.

- **My notes** is yours to edit. Select **Save Notes**, and the time appears next to the button, such as "Last saved Dec 17, 2026 · 8:30 PM".
- Below them are everyone else's notes, with their name and date, read only.
- Notes belong to the candidate, not to one meeting, and can be changed at any time. Feedback is the score for one round and cannot be changed.
- Empty your notes and save to delete them.

### Activity: who changed what

**Added** · *Why:* when a meeting moves or someone is swapped out, the team needs to know who did it.

![Activity of a meeting](guide/10-activity.png)

Select **Activity** on any meeting to see each change, the latest first, with who made it and the date, such as:

- "Demo Recruiter changed the time: Dec 20, 10:00 AM → Dec 21, 10:00 AM"
- "Demo Recruiter changed the interviewers: Mia, Ploy → Dan, Mia, Ploy"
- "Demo Recruiter changed the status: Pending → Confirmed"
- "Demo Recruiter created the meeting"

When a whole meeting moves and keeps its length, only the start time is listed, because the end moves with it. Changes to the meeting's notes say only "updated the meeting notes", without the text.

### Add to Calendar and My Calendar

**Added** · *Why:* interviewers live in their own calendar app, and no email is sent.

![My Calendar](guide/11-calendar.png)

- **Add to Calendar** on an upcoming meeting downloads an `.ics` file in the standard iCalendar format (RFC 5545), to add to a calendar app.
- **My Calendar**, the calendar icon in the top bar (in the ☰ menu on a phone), shows a month of the meetings you interview in. Days with meetings show how many. Select a day to list its meetings; select a meeting to open the candidate. Cancelled meetings are not shown.

### Works on phones, in dark mode and by keyboard

**Added** · *Why:* interviewers check their schedule on the move, and the app should work for everyone.

![Dashboard on a phone in the dark theme](guide/12-phone-dark.png)

- Every page works from 360 px wide phones to desktops, without sideways scrolling.
- The sun and moon button switches between the light and dark themes. The first visit follows your device.
- Every action works by keyboard, and text keeps a contrast of at least 4.5:1 in both themes.

### Small things that prevent mistakes

**Added**

- **Unsaved changes.** Leaving a form with unsaved changes asks "Leave without saving?".
- **Time zone.** Pages with times say which time zone they use, such as "Times shown in Asia/Bangkok (GMT+7)". Times are stored in UTC, so people in different time zones see the same meeting correctly.
- **Messages after each action**, such as "Meeting booked", "Changes saved" and "Meeting cancelled".
- **Waking up.** On the free plan the server sleeps; the app says so and keeps trying for about a minute and a half before it asks you to press **Try again**.
- **Page not found.** The address of a meeting that was deleted, or any other address that does not exist, shows "Page not found" with **Back to Dashboard**.

---

## Limitations

What the app does not do yet, and the plan for each, are in the README: [Limitations](../README.md#limitations) and [What's next](../README.md#whats-next), and in section 13 of [`docs/SPEC.md`](SPEC.md) (in Thai).
