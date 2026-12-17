import { z } from 'zod';
import { Outcome, Position } from '../../generated/prisma/enums.js';
import { changesSchema, emailField, requiredText, text } from '../../lib/fields.js';

export const candidateSchema = z.strictObject({
  name: requiredText(100, 'Enter a name.'),
  email: emailField,
  position: z.enum(Position, 'Choose a position.'),
});

export type CandidateInput = z.infer<typeof candidateSchema>;

export const updateCandidateSchema = changesSchema(candidateSchema.shape);

export type UpdateCandidateInput = z.infer<typeof updateCandidateSchema>;

/** Unlike feedback, an empty note is allowed: it deletes the note. */
export const noteSchema = z.strictObject({ body: text(5000) });

export type NoteInput = z.infer<typeof noteSchema>;

export const outcomeSchema = z.strictObject({ outcome: z.enum(Outcome, 'Choose an outcome.') });

export type OutcomeInput = z.infer<typeof outcomeSchema>;

export const searchCandidatesSchema = z.object({ q: text(254).default('') });

export type SearchCandidatesQuery = z.infer<typeof searchCandidatesSchema>;
