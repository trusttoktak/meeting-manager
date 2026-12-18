import { test as teardown } from '@playwright/test';
import { apiAs, deleteMeeting, findMeetings, listUsers, updateUser } from './support/api.ts';
import { QUOTES_HINT, RECRUITER_EMAIL, samplePassword } from './support/env.ts';
import { CLEANUP_NOTE, cleanupNote } from './support/notes.ts';

/**
 * Removes what the tests made, also when they failed: the meetings of every "e2e-" candidate, with their feedback and
 * history (SPEC 7). Accounts cannot be deleted through the API, so the "e2e-" ones are disabled, and candidates stay.
 * A run that is not cleaned up this way cannot leave meetings that overlap those of the next run.
 */
teardown('Clean-up: delete the meetings of the tests and disable their accounts', async () => {
  // A session of its own, as the setup may have failed before it kept one
  const api = await apiAs();
  const login = await api.post('auth/login', {
    data: { email: RECRUITER_EMAIL, password: samplePassword() },
  });
  if (!login.ok()) throw new Error(`The recruiter could not log in to clean up: ${login.status()}. Check E2E_PASSWORD. ${QUOTES_HINT}`);

  const meetings = (await findMeetings(api, 'e2e-')).filter((meeting) => meeting.candidate.email.startsWith('e2e-'));
  for (const meeting of meetings) await deleteMeeting(api, meeting.id);

  const accounts = (await listUsers(api)).filter((user) => user.email.startsWith('e2e-') && user.status !== 'DISABLED');
  for (const account of accounts) await updateUser(api, account.id, { status: 'DISABLED' });
  await api.dispose();

  teardown.info().annotations.push({
    type: CLEANUP_NOTE,
    description: cleanupNote(meetings.length, accounts.length),
  });
});
