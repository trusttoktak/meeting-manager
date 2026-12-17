import type { Prisma } from '../../generated/prisma/client.js';
import type { ListMeetingsQuery } from './schema.js';

/** What counts as upcoming or history, and in which order (SPEC section 3). */
export const meetingViews = {
  upcoming: {
    where: (now: Date) => ({ status: { not: 'CANCELLED' }, endAt: { gt: now } }),
    orderBy: [{ startAt: 'asc' }, { id: 'asc' }],
  },
  history: {
    where: (now: Date) => ({ OR: [{ status: 'CANCELLED' }, { endAt: { lte: now } }] }),
    orderBy: [{ startAt: 'desc' }, { id: 'desc' }],
  },
} satisfies Record<
  ListMeetingsQuery['view'],
  { where: (now: Date) => Prisma.MeetingWhereInput; orderBy: Prisma.MeetingOrderByWithRelationInput[] }
>;
