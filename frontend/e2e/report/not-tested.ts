/** What the end-to-end tests leave out, in every report: why, and who checks it instead (CLAUDE.md, SPEC 10). */

export interface NotTested {
  item: string;
  reason: string;
  who: string;
  coveredBy: string;
}

export const NOT_TESTED: NotTested[] = [
  {
    item: 'Opening the calendar file in Google Calendar, Outlook or Apple Calendar',
    reason: 'Needs real accounts and apps. The tests only check the file that the browser receives.',
    who: 'The user or the evaluator, by importing the file',
    coveredBy:
      'Backend integration tests compare the lines of the file: the title, the UTC times and the type, the meeting id as UID, escaping, no control characters and folding after 75 bytes. E2E-3 reads BEGIN:VCALENDAR, the UID and the SUMMARY of the file it downloads. No calendar app or calendar parser reads the file.',
  },
  {
    item: 'Downloading the calendar file in Safari or on iOS',
    reason: 'The tests run in Chromium only.',
    who: 'By hand on a real iPhone or Mac',
    coveredBy: 'None',
  },
  {
    item: 'A real screen reader',
    reason: 'The tests find elements by role and label, but cannot hear what a screen reader says.',
    who: 'By hand with NVDA or VoiceOver',
    coveredBy: 'Frontend component tests by role and label',
  },
  {
    item: 'Firefox and WebKit',
    reason: 'The tests run in Chromium only.',
    who: 'By hand in other browsers',
    coveredBy: 'None',
  },
  {
    item: 'The deployed site on Render: waking up the server (about a minute), the /api rewrite and cookies through the proxy',
    reason: 'End-to-end tests must not run against a deployed site (SPEC 10).',
    who: 'Checked by hand by the Lead after deploy',
    coveredBy: 'Frontend component tests of "Waking up the server" (SPEC 10)',
  },
  {
    item: 'Errors of rules R1–R14, such as both kinds of overlap (409), booking at the same moment and too many logins',
    reason: 'Not part of the three paths of SPEC 10.',
    who: 'Agent Backend and Agent Frontend, in their own tests',
    coveredBy: 'Backend integration tests on PostgreSQL, frontend component tests',
  },
  {
    item: 'Interview Notes, Schedule Next Round, closing an outcome, Edit Candidate, rejecting, disabling or enabling an account, changing a role, Logout, an expired session, Leave without saving',
    reason: 'Not part of the three paths of SPEC 10. E2E-4 opens these pages only for their layout.',
    who: 'Agent Frontend and Agent Backend, in their own tests',
    coveredBy: 'Frontend component tests, backend integration tests',
  },
  {
    item: 'The dashboard beyond what E2E-3 uses: pages of 10, the status filter, and the tab, search, filters and page kept in the address',
    reason: 'Not part of the three paths of SPEC 10. E2E-3 uses the search and "My interviews only" only to find its meeting.',
    who: 'Agent Frontend and Agent Backend, in their own tests',
    coveredBy: 'Frontend component tests of the dashboard and its filters, backend integration tests of listing meetings',
  },
  {
    item: 'Login with a wrong password or a disabled account, and the message "Incorrect email or password"',
    reason: 'Not part of the three paths of SPEC 10. E2E-1 logs in only before and after the account is approved.',
    who: 'Agent Frontend and Agent Backend, in their own tests',
    coveredBy: 'Frontend component tests of Login, backend integration tests of login (R10)',
  },
  {
    item: 'The errors of Sign Up: a rule of the password not met, a password that is too easy to guess, passwords that do not match, an email that is taken, and Show / Hide',
    reason: 'E2E-1 signs up once, with a form that is right.',
    who: 'Agent Frontend and Agent Backend, in their own tests',
    coveredBy: 'Frontend component tests of Sign Up, backend integration tests of signing up',
  },
  {
    item: 'The booking form beyond E2E-2: searching a candidate and "Use this candidate", a closed candidate, Available and Busy, an interviewer marked Disabled, the edit address of a cancelled meeting, and Back of the browser after saving',
    reason: 'E2E-2 books a new candidate with one interviewer, and edits that meeting.',
    who: 'Agent Frontend, in its component tests',
    coveredBy: 'Frontend component tests of the booking and edit forms',
  },
  {
    item: 'Add to Calendar when it fails: a meeting cancelled or deleted in the meantime, a server that cannot be reached or fails, and pressing it again while the file comes',
    reason: 'E2E-3 saves the file once, when it works.',
    who: 'Agent Frontend and Agent Backend, in their own tests',
    coveredBy: 'Frontend component tests of Add to Calendar, backend integration tests of the calendar file',
  },
  {
    item: 'My Calendar beyond today: other months, a day in the address (?date=), days of the month before or after, and its loading and error states',
    reason: 'E2E-3 opens My Calendar on today only.',
    who: 'Agent Frontend, in its component tests',
    coveredBy: 'Frontend component tests of My Calendar',
  },
  {
    item: 'The count of "Team (n)" in the menu as it changes: after another page opens, and when the user comes back to the browser tab',
    reason: 'E2E-1 checks the accounts on the Team page, not the count in the menu.',
    who: 'Agent Frontend, in its component tests',
    coveredBy: 'Frontend component tests of Team and of the menu',
  },
  {
    item: 'Approving an account at 360px',
    reason: 'Only E2E-2 runs at 360px, in the dark theme. E2E-4 opens Team at 360px for its layout, but presses nothing.',
    who: 'Agent Frontend, by hand at 360px in both themes',
    coveredBy: 'Frontend component tests of Team, which have no width; pictures of Team at 360px in E2E-4',
  },
  {
    item: 'The loading and error states of each page, and Try again',
    reason: 'The tests run against an app that works, with sample data, and E2E-4 measures each page once it has loaded.',
    who: 'Agent Frontend, in its component tests',
    coveredBy: 'Frontend component tests of each page',
  },
  {
    item: 'The theme switch, and the choice that it keeps',
    reason: 'E2E-4 sets the theme through the setting of the browser, light or dark, not through the switch.',
    who: 'Agent Frontend, in its component tests',
    coveredBy: 'Frontend component tests of the theme switch and of the theme that is set before React starts',
  },
  {
    item: 'An interviewer who types the address of Team, Schedule Meeting or the edit form of a meeting',
    reason: 'E2E-1 checks that an interviewer sees no Schedule Meeting and no Team, and Setup that there is no Schedule Meeting, but neither types these addresses.',
    who: 'Agent Frontend and Agent Backend, in their own tests',
    coveredBy: 'Frontend component tests that send an interviewer to the dashboard, backend integration tests that refuse with 403',
  },
  {
    item: 'The layout of what opens on a page: dialogs, the ☰ menu, lists of a select, and the pages as an interviewer sees them',
    reason:
      'E2E-4 measures each page as it opens, and the History tabs, as a recruiter. E2E-2 takes pictures of the dialogs to cancel and to delete, at 1280px and at 360px in the dark theme, and E2E-3 of Add Feedback, but they do not measure them.',
    who: 'Agent Frontend, by hand at 360, 768 and 1280px in both themes',
    coveredBy: 'Frontend component tests of dialogs and of the menu by role; pictures of E2E-2 and E2E-3',
  },
  {
    item: 'Errors in the console while E2E-1, E2E-2 and E2E-3 run, in dialogs and menus, and after a page has settled',
    reason:
      'E2E-4 collects them for each page from the start of a size until its picture is taken. The paths do not. An error that comes later, such as a request tried again a few seconds after it failed, is counted in the next size, and one after the last size of a page is not seen.',
    who: 'Agent Frontend, with the console of the browser open while trying the app',
    coveredBy: 'E2E-4 on every page as it opens',
  },
  {
    item: 'The sizes of SPEC 4.8: touch targets of 44px, fields of 16px on a phone, and content at most 1120px wide',
    reason: 'E2E-4 checks scrolling sideways and contrast only, not sizes.',
    who: 'Agent Frontend, by hand with the developer tools of the browser',
    coveredBy: 'None',
  },
  {
    item: 'Real phones: touch and the on-screen keyboard',
    reason: '360px is the size of a window in desktop Chromium, not a phone.',
    who: 'By hand on a phone',
    coveredBy: 'None',
  },
  {
    item: 'Other timezones and daylight saving time',
    reason: 'The browser of the tests is set to Asia/Bangkok, so that times read the same on every machine.',
    who: 'Agent Frontend, in its unit tests of dates',
    coveredBy: 'Frontend unit tests of dates',
  },
];
