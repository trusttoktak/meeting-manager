import type { Meeting } from '../../api/types';

export type MeetingView = 'upcoming' | 'history';

/** What the dashboard shows. The address of the page is the only place that holds it. */
export interface MeetingFilters {
  view: MeetingView;
  q: string;
  /** Unset for every status */
  status: Meeting['status'] | undefined;
  /** Only meetings where the user is an interviewer */
  mine: boolean;
  page: number;
}
