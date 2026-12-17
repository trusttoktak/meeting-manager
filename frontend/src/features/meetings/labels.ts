import type { Meeting } from '../../api/types';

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
