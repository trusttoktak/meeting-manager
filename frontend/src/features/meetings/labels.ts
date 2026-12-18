import type { Meeting } from '../../api/types';
import { formatDateTime } from '../../lib/dates';

export const statusLabels: Record<Meeting['status'], string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

export const typeLabels: Record<Meeting['type'], string> = {
  ONSITE: 'Onsite',
  ZOOM: 'Zoom',
  GOOGLE_MEET: 'Google Meet',
};

/**
 * Ends the screen reader name of a button of a meeting (SPEC 4, every page). Meetings without a title of their own have
 * the same one (SPEC 2): the start tells them apart, and a cancelled one from one booked again at its time.
 */
export const tellApart = ({ startAt, status }: Pick<Meeting, 'startAt' | 'status'>) =>
  `${formatDateTime(startAt)}${status === 'CANCELLED' ? `, ${statusLabels.CANCELLED}` : ''}`;
