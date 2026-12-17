import { z } from 'zod';
import { Role } from '../../generated/prisma/client.js';
import { changesSchema, dateTimeField, idField } from '../../lib/fields.js';

export const listInterviewersSchema = z
  .object({
    startAt: dateTimeField.optional(),
    endAt: dateTimeField.optional(),
    excludeMeetingId: idField('Use the id of a meeting.').optional(),
  })
  .superRefine(({ startAt, endAt }, context) => {
    if (startAt && !endAt) context.addIssue({ code: 'custom', path: ['endAt'], message: 'Send the end time too.' });
    if (endAt && !startAt) context.addIssue({ code: 'custom', path: ['startAt'], message: 'Send the start time too.' });
    if (startAt && endAt && endAt <= startAt) {
      context.addIssue({ code: 'custom', path: ['endAt'], message: 'End time must be after start time.' });
    }
  });

export type ListInterviewersQuery = z.infer<typeof listInterviewersSchema>;

/** An account never goes back to `PENDING`. */
export const updateUserSchema = changesSchema({
  role: z.enum(Role, 'Choose a role.'),
  status: z.enum(['ACTIVE', 'DISABLED'], 'Choose ACTIVE or DISABLED.'),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
