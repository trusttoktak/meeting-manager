import { z } from 'zod';
import { Position } from '../../generated/prisma/enums.js';
import { emailField, requiredText } from '../../lib/fields.js';

export const candidateSchema = z.strictObject({
  name: requiredText(100, 'Enter a name.'),
  email: emailField,
  position: z.enum(Position, 'Choose a position.'),
});

export type CandidateInput = z.infer<typeof candidateSchema>;
