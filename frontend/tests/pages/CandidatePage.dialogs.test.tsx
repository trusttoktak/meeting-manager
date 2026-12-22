import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { db, ids, signInAs } from '../../src/mocks/db';
import { card, cardIn, dialog, idOf, meetingOf, NEXT, noDialog, openCandidate, PAST, RUNNING, section, showTab, tab, titles } from '../candidate-steps';
import { errorOf } from '../meeting-form-steps';
import { setupMockApi } from '../render-app';

const WAKING = 'Waking up the server, this can take about a minute';
const server = setupMockApi();
const serverError = () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'stack trace' } }, { status: 500 });

/** Records what reaches the API, other than reading. */
function recordChanges() {
  const calls: [method: string, path: string, body: unknown][] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'GET') return;
    const path = new URL(request.url).pathname.replace('/api', '');
    void request.clone().text().then((text) => calls.push([request.method, path, text ? (JSON.parse(text) as unknown) : undefined]));
  });
  return calls;
}

describe('cancelling and deleting a meeting (SPEC 4.4, 4.5)', () => {
  const askCancel = async () => {
    await userEvent.click(card(NEXT).getByRole('button', { name: /^Cancel Meeting/ }));
    return dialog('Cancel this meeting?');
  };
  /** The past one is in the History tab. */
  const askDelete = async (title = PAST) => {
    if (title === PAST) await showTab('History');
    await userEvent.click(card(title).getByRole('button', { name: /^Delete/ }));
    return dialog('Delete this meeting?');
  };

  it('asks first, and names the meeting and the offset of its day', async () => {
    const calls = recordChanges();
    await openCandidate();
    const ask = await askCancel();
    expect(ask.getByText("It will move to History as Cancelled. This can't be undone.")).toBeInTheDocument();
    expect(ask.getByText(NEXT)).toBeInTheDocument();
    expect(ask.getByText('Dec 18, 2026 · 10:00 AM – 11:00 AM (GMT+7)')).toBeInTheDocument();
    await userEvent.click(ask.getByRole('button', { name: 'Keep Meeting' }));
    await noDialog();
    expect(calls).toEqual([]);
    expect(card(NEXT).getByRole('button', { name: /^Cancel Meeting/ })).toHaveFocus();
  });

  it('moves a cancelled meeting to the history', async () => {
    const calls = recordChanges();
    await openCandidate();
    const { id } = meetingOf('Alice', NEXT);
    await userEvent.click((await askCancel()).getByRole('button', { name: 'Cancel Meeting' }));
    expect(await screen.findByText('Meeting cancelled')).toBeInTheDocument();
    await waitFor(() => expect(tab('History')).toHaveTextContent('History (2)'));
    expect(tab('Meeting Info')).toHaveTextContent('Meeting Info (1)');
    expect(calls).toEqual([['POST', `/meetings/${id}/cancel`, undefined]]);
    await noDialog();
    // The button is gone, so the keyboard goes on at the tab in view.
    await waitFor(() => expect(tab('Meeting Info')).toHaveFocus());
    await showTab('History');
    expect(titles(section('History'))).toEqual([NEXT, PAST]);
    expect(cardIn(section('History'), NEXT).getByText('Cancelled')).toBeInTheDocument();
  });

  it('deletes a meeting for good, and keeps the candidate', async () => {
    const calls = recordChanges();
    await openCandidate();
    const { id } = meetingOf('Alice', PAST);
    const ask = await askDelete();
    expect(ask.getByText('The meeting and its feedback will be permanently removed.')).toBeInTheDocument();
    expect(ask.getByText('Dec 14, 2026 · 2:00 PM – 3:00 PM (GMT+7)')).toBeInTheDocument();
    expect(ask.getByRole('button', { name: 'Keep Meeting' })).toBeInTheDocument();
    await userEvent.click(ask.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Meeting deleted')).toBeInTheDocument();
    expect(await section('History').findByText('No past meetings')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alice', level: 1 })).toBeInTheDocument();
    expect(calls).toEqual([['DELETE', `/meetings/${id}`, undefined]]);
  });

  it('R4: says so when somebody else cancelled it first, and shows that', async () => {
    await openCandidate();
    const ask = await askCancel();
    meetingOf('Alice', NEXT).status = 'CANCELLED';
    await userEvent.click(ask.getByRole('button', { name: 'Cancel Meeting' }));
    expect(await ask.findByText('This meeting has been cancelled.')).toBeInTheDocument();
    await waitFor(() => expect(titles(section('Meeting Info'))).not.toContain(NEXT));
    expect(tab('History')).toHaveTextContent('History (2)');
    expect(screen.queryByText('Meeting cancelled')).not.toBeInTheDocument();
  });

  it('can be tried again after a failure, and is sent once however often it is pressed', async () => {
    await openCandidate();
    server.use(http.delete('/api/meetings/:id', serverError, { once: true }));
    const ask = await askDelete();
    await userEvent.click(ask.getByRole('button', { name: 'Delete' }));
    expect(await ask.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
    const calls = recordChanges();
    await userEvent.dblClick(ask.getByRole('button', { name: /Delete$/ }));
    expect(await screen.findByText('Meeting deleted')).toBeInTheDocument();
    expect(calls).toHaveLength(1);
  });

  it('closes after it is done, also when the page cannot be loaded again yet (SPEC 10)', async () => {
    await openCandidate();
    const ask = await askDelete();
    server.use(http.get('/api/candidates/:id', () => new HttpResponse(null, { status: 503 })));
    await userEvent.click(ask.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Meeting deleted')).toBeInTheDocument();
    await waitFor(noDialog);
  });

  it('does not ask for the activity of a meeting that is gone', async () => {
    await openCandidate();
    await showTab('History');
    await userEvent.click(card(PAST).getByRole('button', { name: /^Activity/ }));
    await card(PAST).findByText(/created the meeting/);
    // Slow enough to see what the open activity does before the meeting leaves the page
    server.use(http.get('/api/candidates/:id', async () => { await new Promise((resolve) => setTimeout(resolve, 500)); }));
    const reads: string[] = [];
    server.events.on('request:start', ({ request }) => void (request.method === 'GET' && reads.push(new URL(request.url).pathname)));
    await userEvent.click((await askDelete()).getByRole('button', { name: 'Delete' }));
    expect(await section('History').findByText('No past meetings')).toBeInTheDocument();
    expect(reads).toContain(`/api/candidates/${ids.alice}`);
    expect(reads.filter((path) => path.endsWith('/activity'))).toEqual([]);
  });

  it('keeps the keyboard in the same part of the page when a slow answer takes the button away', async () => {
    await openCandidate();
    const ask = await askCancel();
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(http.get('/api/candidates/:id', async () => { await gate; }));
    await userEvent.click(ask.getByRole('button', { name: 'Cancel Meeting' }));
    await screen.findByText('Meeting cancelled');
    await waitFor(noDialog);
    expect(card(NEXT).getByRole('button', { name: /^Cancel Meeting/ })).toHaveFocus();
    answer();
    await waitFor(() => expect(titles(section('Meeting Info'))).not.toContain(NEXT));
    await waitFor(() => expect(tab('Meeting Info')).toHaveFocus());
  });

  it('asks to try again when a sleeping server refuses it, as it is not sent again by itself (SPEC 10)', async () => {
    await openCandidate();
    const ask = await askCancel();
    server.use(http.post('/api/meetings/:id/cancel', () => new HttpResponse(null, { status: 503 })));
    await userEvent.click(ask.getByRole('button', { name: 'Cancel Meeting' }));
    expect(await ask.findByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
  });

  it('closes with Esc', async () => {
    await openCandidate();
    await askDelete(NEXT);
    await userEvent.keyboard('{Escape}');
    await noDialog();
    expect(titles(section('Meeting Info'))).toContain(NEXT);
  });
});

describe('adding feedback (SPEC 4.4, 4.5)', () => {
  /** The past one is in the History tab. */
  async function openFeedback(title = PAST) {
    if (title === PAST) await showTab('History');
    await userEvent.click(card(title).getByRole('button', { name: /^Add Feedback/ }));
    return dialog('Add Feedback');
  }

  /** Presses the button that the user sees. The radio itself is hidden behind it. */
  async function rate(form: Awaited<ReturnType<typeof dialog>>, rating: string) {
    const radio = within(form.getByRole('radiogroup', { name: 'Rating' })).getByRole('radio', { name: rating });
    await userEvent.click(radio.closest('label') as HTMLElement);
    expect(radio).toBeChecked();
  }

  it('saves a rating and a comment, and shows them first', async () => {
    const calls = recordChanges();
    await openCandidate('Alice', 'dan');
    const form = await openFeedback();
    expect(form.getByText(`Alice · ${PAST}`)).toBeInTheDocument();
    await rate(form, '5');
    await userEvent.type(form.getByRole('textbox', { name: 'Comment' }), ' Better than I thought. ');
    await userEvent.click(form.getByRole('button', { name: 'Save Feedback' }));
    expect(await screen.findByText('Feedback saved')).toBeInTheDocument();
    await waitFor(() => expect(card(PAST).getAllByText(/^\d \/ 5$/).map((item) => item.textContent)).toEqual(['5 / 5', '4 / 5']));
    expect(card(PAST).getByText('Better than I thought.')).toBeInTheDocument();
    expect(calls).toEqual([['POST', `/meetings/${meetingOf('Alice', PAST).id}/feedback`, { rating: 5, comment: 'Better than I thought.' }]]);
    await noDialog();
  });

  it('can be given during the interview', async () => {
    await openCandidate('Hiro', 'mia');
    const form = await openFeedback(RUNNING);
    await rate(form, '3');
    await userEvent.type(form.getByRole('textbox', { name: 'Comment' }), 'So far so good.');
    await userEvent.click(form.getByRole('button', { name: 'Save Feedback' }));
    expect(await cardIn(section('Meeting Info'), RUNNING).findByText('3 / 5')).toBeInTheDocument();
  });

  it('asks for what is missing, and sends nothing', async () => {
    const calls = recordChanges();
    await openCandidate();
    const form = await openFeedback();
    await userEvent.type(form.getByRole('textbox', { name: 'Comment' }), '  ');
    await userEvent.click(form.getByRole('button', { name: 'Save Feedback' }));
    expect(await form.findByText('Choose a rating')).toBeInTheDocument();
    await waitFor(() => expect(errorOf(form.getByRole('textbox', { name: 'Comment' }))).toBe('Enter a comment'));
    expect(calls).toEqual([]);
  });

  it('keeps what was entered when it cannot be saved', async () => {
    await openCandidate();
    server.use(http.post('/api/meetings/:id/feedback', serverError));
    const form = await openFeedback();
    await rate(form, '2');
    await userEvent.type(form.getByRole('textbox', { name: 'Comment' }), 'Too slow');
    await userEvent.click(form.getByRole('button', { name: 'Save Feedback' }));
    expect(await form.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
    expect(form.getByRole('textbox', { name: 'Comment' })).toHaveValue('Too slow');
    expect(form.getByRole('radio', { name: '2' })).toBeChecked();
  });

  it('can be tried again after a failure, and is sent once however often the button is pressed', async () => {
    await openCandidate();
    server.use(http.post('/api/meetings/:id/feedback', serverError, { once: true }));
    const form = await openFeedback();
    await rate(form, '2');
    await userEvent.type(form.getByRole('textbox', { name: 'Comment' }), 'Too slow');
    await userEvent.click(form.getByRole('button', { name: 'Save Feedback' }));
    expect(await form.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
    const calls = recordChanges();
    await userEvent.dblClick(form.getByRole('button', { name: /Save Feedback$/ }));
    expect(await screen.findByText('Feedback saved')).toBeInTheDocument();
    expect(calls).toHaveLength(1);
  });

  it('asks before the page is left with feedback that is not saved', async () => {
    const { router, currentPath } = await openCandidate();
    const form = await openFeedback();
    await userEvent.type(form.getByRole('textbox', { name: 'Comment' }), 'Half done');
    act(() => void router.navigate('/'));
    await userEvent.click((await dialog('Leave without saving?')).getByRole('button', { name: 'Stay' }));
    expect(currentPath()).toBe(`/candidates/${ids.alice}`);
    expect(form.getByRole('textbox', { name: 'Comment' })).toHaveValue('Half done');
    // Closed on purpose: nothing is left to ask about.
    await userEvent.click(form.getByText('Close'));
    await noDialog();
    act(() => void router.navigate('/'));
    expect(await screen.findByRole('heading', { name: 'Upcoming Meetings' })).toBeInTheDocument();
  });
});

describe('leaving with something that is not saved (SPEC 4, every page)', () => {
  it('asks above the dialog that is open, also when it has asked before', async () => {
    const { router } = await openCandidate();
    await userEvent.type(screen.getByRole('textbox', { name: 'My notes' }), ' Draft');
    act(() => void router.navigate('/'));
    await userEvent.click((await dialog('Leave without saving?')).getByRole('button', { name: 'Stay' }));
    await noDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Candidate' }));
    await dialog('Edit Candidate');
    act(() => void router.navigate('/'));
    await dialog('Leave without saving?');
    // They have the same z-index, so the last one in the document is the one that can be seen.
    expect(screen.getAllByRole('dialog').at(-1)).toHaveTextContent('Leave without saving?');
  });

  it('stops asking once it is saved, and stays on the page', async () => {
    const { router, currentPath } = await openCandidate();
    let answer = () => {};
    const gate = new Promise<void>((resolve) => { answer = resolve; });
    server.use(http.put('/api/candidates/:id/notes', async () => { await gate; }));
    await userEvent.type(screen.getByRole('textbox', { name: 'My notes' }), ' Draft');
    await userEvent.click(screen.getByRole('button', { name: 'Save Notes' }));
    act(() => void router.navigate('/'));
    await dialog('Leave without saving?');
    answer();
    expect(await screen.findByText('Notes saved')).toBeInTheDocument();
    await noDialog();
    expect(currentPath()).toBe(`/candidates/${ids.alice}`);
  });

  it('asks in the words of the browser when the tab is closed, but not when an email address is used', async () => {
    await openCandidate();
    await userEvent.type(screen.getByRole('textbox', { name: 'My notes' }), ' Draft');
    const isAsked = () => !fireEvent(window, new Event('beforeunload', { cancelable: true }));
    expect(isAsked()).toBe(true);
    // The browser sends the same event when it opens the mail program, although the page stays.
    await userEvent.click(screen.getByRole('link', { name: 'alice@example.com' }));
    expect(isAsked()).toBe(false);
    vi.setSystemTime(Date.now() + 2000);
    expect(isAsked()).toBe(true);
  });

  it('goes to Login without asking when the session has expired', async () => {
    await openCandidate();
    await userEvent.type(screen.getByRole('textbox', { name: 'My notes' }), ' Draft');
    signInAs(null);
    await userEvent.click(screen.getByRole('button', { name: 'Save Notes' }));
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('goes to Login without asking when the session expires in a dialog', async () => {
    await openCandidate();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Candidate' }));
    const form = await dialog('Edit Candidate');
    await userEvent.type(form.getByRole('textbox', { name: 'Name' }), ' Wong');
    signInAs(null);
    await userEvent.click(form.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Your session has expired')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('editing the candidate (SPEC 4.4, 4.5)', () => {
  async function openEdit() {
    await userEvent.click(screen.getByRole('button', { name: 'Edit Candidate' }));
    return dialog('Edit Candidate');
  }

  it('sends only what changed, and leaves the titles of the meetings alone', async () => {
    const calls = recordChanges();
    await openCandidate();
    const form = await openEdit();
    const name = form.getByRole('textbox', { name: 'Name' });
    expect(name).toHaveValue('Alice');
    expect(form.getByRole('textbox', { name: 'Email' })).toHaveValue('alice@example.com');
    expect(form.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    await userEvent.type(name, ' Wong');
    await userEvent.click(form.getByRole('combobox', { name: 'Position' }));
    await userEvent.click(await screen.findByTitle('QA Engineer'));
    await userEvent.click(form.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Alice Wong', level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Applied for QA Engineer/)).toBeInTheDocument();
    expect(titles(section('Meeting Info'))).toContain(NEXT);
    expect(calls).toEqual([['PATCH', `/candidates/${ids.alice}`, { name: 'Alice Wong', position: 'QA_ENGINEER' }]]);
  });

  it('R14: says at the email whose it is already, until it is changed', async () => {
    await openCandidate();
    const form = await openEdit();
    const email = form.getByRole('textbox', { name: 'Email' });
    await userEvent.clear(email);
    await userEvent.type(email, 'BOB@example.com');
    await userEvent.click(form.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(errorOf(email)).toBe('This email belongs to Bob (Backend Engineer).'));
    expect(email).toHaveValue('BOB@example.com');
    expect(form.queryByText('A candidate with this email already exists.')).not.toBeInTheDocument();
    await userEvent.type(email, 'x');
    await waitFor(() => expect(errorOf(email)).toBe(''));
  });

  it('asks for a name and a real email address', async () => {
    const calls = recordChanges();
    await openCandidate();
    const form = await openEdit();
    await userEvent.clear(form.getByRole('textbox', { name: 'Name' }));
    await userEvent.clear(form.getByRole('textbox', { name: 'Email' }));
    await userEvent.type(form.getByRole('textbox', { name: 'Email' }), 'alice');
    await userEvent.click(form.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(errorOf(form.getByRole('textbox', { name: 'Name' }))).toBe('Enter a name'));
    await waitFor(() => expect(errorOf(form.getByRole('textbox', { name: 'Email' }))).toBe('Enter a valid email address'));
    expect(calls).toEqual([]);
  });

  it.each(['a!b@example.com', 'ä@example.com'])('rejects %s as the API would, and sends nothing', async (address) => {
    const calls = recordChanges();
    await openCandidate();
    const form = await openEdit();
    await userEvent.clear(form.getByRole('textbox', { name: 'Email' }));
    await userEvent.type(form.getByRole('textbox', { name: 'Email' }), address);
    await userEvent.click(form.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(errorOf(form.getByRole('textbox', { name: 'Email' }))).toBe('Enter a valid email address'));
    expect(calls).toEqual([]);
  });

  it('shows a message of the API at the field it is about', async () => {
    await openCandidate();
    const details = [{ field: 'name', message: 'Use another name.' }];
    server.use(
      http.patch('/api/candidates/:id', () =>
        HttpResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Please check the form.', details } }, { status: 400 }),
      ),
    );
    const form = await openEdit();
    await userEvent.type(form.getByRole('textbox', { name: 'Name' }), '!');
    await userEvent.click(form.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(errorOf(form.getByRole('textbox', { name: 'Name' }))).toBe('Use another name.'));
  });

  it('starts from what is stored every time it opens', async () => {
    await openCandidate();
    await userEvent.type((await openEdit()).getByRole('textbox', { name: 'Name' }), ' X');
    await userEvent.keyboard('{Escape}');
    await noDialog();
    expect((await openEdit()).getByRole('textbox', { name: 'Name' })).toHaveValue('Alice');
  });
});

describe('the outcome of a candidate (SPEC 4.4)', () => {
  const outcome = () => screen.getByRole('combobox', { name: 'Outcome' });
  const STILL_OPEN = 'This candidate still has meetings that have not ended.';
  const choose = async (name: string) => {
    await userEvent.click(outcome());
    await userEvent.click((await screen.findAllByTitle(name)).at(-1) as HTMLElement);
  };
  const endAll = (name: string) => {
    db.meetings = db.meetings.filter((meeting) => meeting.candidateId !== idOf(name) || Date.parse(meeting.endAt) < Date.now());
  };

  it('closes a candidate without meetings to come, and opens them again', async () => {
    const calls = recordChanges();
    endAll('Alice');
    await openCandidate();
    await choose('Passed');
    expect(await screen.findByText('Outcome saved')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Schedule Next Round' })).not.toBeInTheDocument());
    await choose('In progress');
    expect(await screen.findByRole('link', { name: 'Schedule Next Round' })).toBeInTheDocument();
    expect(calls).toEqual([
      ['PUT', `/candidates/${ids.alice}/outcome`, { outcome: 'PASSED' }],
      ['PUT', `/candidates/${ids.alice}/outcome`, { outcome: 'IN_PROGRESS' }],
    ]);
  });

  it('R13: does not let a candidate be closed while a meeting has not ended, and says why', async () => {
    const calls = recordChanges();
    await openCandidate();
    await userEvent.click(outcome());
    expect(await screen.findByText(STILL_OPEN)).toBeInTheDocument();
    for (const name of ['Passed', 'Rejected']) await userEvent.click(screen.getByTitle(name), { pointerEventsCheck: 0 });
    expect(calls).toEqual([]);
  });

  it('R13: says why when somebody booked a meeting in the meantime', async () => {
    const meetings = db.meetings;
    endAll('Alice');
    await openCandidate();
    db.meetings = meetings;
    await choose('Rejected');
    expect(await screen.findByText(STILL_OPEN)).toBeInTheDocument();
    await waitFor(() => expect(tab('Meeting Info')).toHaveTextContent('Meeting Info (2)'));
    expect(screen.getByRole('link', { name: 'Schedule Next Round' })).toBeInTheDocument();
  });

  it('R13: stops saying why when those meetings are gone', async () => {
    const meetings = db.meetings;
    endAll('Alice');
    const { queryClient } = await openCandidate();
    db.meetings = meetings;
    await choose('Rejected');
    expect(await screen.findByRole('alert')).toHaveTextContent(STILL_OPEN);
    await waitFor(() => expect(tab('Meeting Info')).toHaveTextContent('Meeting Info (2)'));
    expect(screen.getByRole('alert')).toHaveTextContent(STILL_OPEN);
    endAll('Alice');
    await act(() => queryClient.invalidateQueries());
    await waitFor(() => expect(tab('Meeting Info')).toHaveTextContent('Meeting Info (0)'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('explains a long wait while it is saved (SPEC 10)', async () => {
    endAll('Alice');
    await openCandidate();
    server.use(http.put('/api/candidates/:id/outcome', () => new Promise<never>(() => {})));
    await choose('Passed');
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
    expect(await screen.findByText(WAKING)).toBeInTheDocument();
  });

  it('asks to try again when a sleeping server refuses it, as it is not sent again by itself (SPEC 10)', async () => {
    endAll('Alice');
    await openCandidate();
    server.use(http.put('/api/candidates/:id/outcome', () => new HttpResponse(null, { status: 503 })));
    await choose('Passed');
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't reach the server. Please try again.");
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
  });
});
