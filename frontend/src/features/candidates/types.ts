import type { Candidate, Meeting } from '../../api/types';

/** The dialog that is open on the Candidate Summary page. Holds what it is about as it was when it opened. */
export type CandidateDialog = { kind: 'edit'; candidate: Candidate } | { kind: MeetingAction; meeting: Meeting };

export type MeetingAction = 'feedback' | 'cancel' | 'delete';

/** What the form for editing a candidate holds */
export type CandidateValues = Pick<Candidate, 'name' | 'email' | 'position'>;
