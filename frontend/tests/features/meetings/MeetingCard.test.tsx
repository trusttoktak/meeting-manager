import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Meeting } from '../../../src/api/types';
import { MeetingCard } from '../../../src/features/meetings/MeetingCard';
import { ThemeProvider } from '../../../src/theme/ThemeProvider';
import { stubDevice } from '../../system-theme';

const dan = { id: 'd', name: 'Dan', email: 'dan@example.com' };
const mia = { id: 'm', name: 'Mia', email: 'mia@example.com' };
// The example of SPEC 8
const meeting: Meeting = {
  id: 'meeting-1',
  title: 'Alice – Software Engineer',
  description: null,
  startAt: '2026-12-18T03:00:00.000Z',
  endAt: '2026-12-18T04:00:00.000Z',
  status: 'CONFIRMED',
  type: 'GOOGLE_MEET',
  candidate: { id: 'alice', name: 'Alice', email: 'alice@example.com', position: 'SOFTWARE_ENGINEER', outcome: 'IN_PROGRESS' },
  interviewers: [dan, mia],
  createdAt: '2026-12-16T02:00:00.000Z',
  updatedAt: '2026-12-16T02:00:00.000Z',
};

const show = (changes: Partial<Meeting> = {}, isHistory = false) =>
  render(<MemoryRouter><ThemeProvider><MeetingCard meeting={{ ...meeting, ...changes }} isHistory={isHistory} /></ThemeProvider></MemoryRouter>);

describe('meeting card (SPEC 4.2)', () => {
  beforeEach(() => { stubDevice(); });

  it('shows who, when, how and by whom, without email addresses', () => {
    const { container } = show();
    expect(screen.getByRole('heading', { name: 'Alice – Software Engineer' })).toBeInTheDocument();
    for (const text of ['Dec 18, 2026 · 10:00 AM – 11:00 AM', 'Google Meet', 'Interviewers: Dan, Mia', 'Confirmed']) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(container).not.toHaveTextContent('@');
  });

  it('shows a title of its own under the heading', () => {
    show({ title: 'Round 2 – System design' });
    expect(screen.getByRole('heading', { name: 'Alice – Software Engineer' })).toBeInTheDocument();
    expect(screen.getByText('Round 2 – System design')).toBeInTheDocument();
  });

  it('does not repeat a title that is the same as the heading', () => {
    show();
    expect(screen.getAllByText('Alice – Software Engineer')).toHaveLength(1);
  });

  it('says when there is no interviewer yet', () => {
    show({ interviewers: [] });
    expect(screen.getByText('No interviewer yet')).toBeInTheDocument();
    expect(screen.queryByText(/Interviewers:/)).not.toBeInTheDocument();
  });

  it.each([
    ['PENDING', 'Pending'],
    ['CANCELLED', 'Cancelled'],
  ] as const)('names the status %s', (status, text) => {
    show({ status });
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it.each([
    ['CONFIRMED', 'Confirmed'],
    ['PENDING', 'Pending'],
  ] as const)('says in the history that it has ended, next to the status %s', (status, text) => {
    show({ status }, true);
    expect(screen.getByText('Ended')).toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('only says that it was cancelled, for a cancelled one in the history', () => {
    show({ status: 'CANCELLED' }, true);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByText('Ended')).not.toBeInTheDocument();
  });

  it('does not say "Ended" outside the history', () => {
    show();
    expect(screen.queryByText('Ended')).not.toBeInTheDocument();
  });

  it.each([
    ['ONSITE', 'Onsite'],
    ['ZOOM', 'Zoom'],
  ] as const)('names the type %s', (type, text) => {
    show({ type });
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it.each([false, true])('links to the candidate, by a name that tells the cards apart (mobile: %s)', (mobile) => {
    stubDevice({ mobile });
    // Two meetings of one candidate without a title of their own: the same heading and the same title (SPEC 2)
    const later = { ...meeting, id: 'meeting-2', startAt: '2026-12-22T07:00:00.000Z', endAt: '2026-12-22T08:00:00.000Z' };
    render(
      <MemoryRouter>
        <ThemeProvider>
          <MeetingCard meeting={meeting} />
          <MeetingCard meeting={later} />
        </ThemeProvider>
      </MemoryRouter>,
    );
    expect(screen.getAllByRole('heading', { name: 'Alice – Software Engineer' })).toHaveLength(2);
    for (const name of ['View Details: Alice – Software Engineer, Dec 18, 2026 · 10:00 AM', 'View Details: Alice – Software Engineer, Dec 22, 2026 · 2:00 PM']) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveTextContent('View Details');
      expect(link).toHaveAttribute('href', '/candidates/alice');
    }
    expect(screen.getAllByText('Confirmed')).toHaveLength(2);
  });

  it('names a cancelled card apart from one booked again at its time', () => {
    show({ status: 'CANCELLED' }, true);
    expect(screen.getByRole('link', { name: 'View Details: Alice – Software Engineer, Dec 18, 2026 · 10:00 AM, Cancelled' })).toHaveTextContent('View Details');
  });
});
