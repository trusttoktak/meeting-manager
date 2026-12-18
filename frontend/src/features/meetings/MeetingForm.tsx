import { Alert, Button, Card, Col, Flex, Form, Input, Row, Select, theme, Typography } from 'antd';
import { useRef, useState } from 'react';
import { Navigate, NavigationType, useLocation, useNavigate } from 'react-router';
import { ApiError, errorMessage, WAKING_MESSAGE } from '../../api/errors';
import type { Candidate, Meeting } from '../../api/types';
import { LeaveGuard } from '../../components/LeaveGuard';
import { useWaking } from '../../components/useWaking';
import { useIsMobile } from '../../theme/useMediaQuery';
import { EMAIL } from '../auth/rules';
import { CandidateNameInput } from '../candidates/CandidateNameInput';
import { outcomeLabels, positionLabels, positionOptions } from '../candidates/labels';
import { useReloadCandidate } from '../candidates/queries';
import { blankValues, hasChanges, hasMeetingChanges, sameTimes, toCreateInput, toPeriod, toUpdateInput, valuesOf } from './form';
import { InterviewersField } from './InterviewersField';
import { statusLabels, typeLabels } from './labels';
import { useSaveMeeting } from './queries';
import type { EditableStatus, MeetingFormValues } from './types';
import { WhenFields } from './WhenFields';

interface MeetingFormProps {
  /** Chosen before the form opens */
  candidate?: Candidate;
  /** Edits this meeting instead of booking a new one */
  meeting?: Meeting;
}

/** Where the form shows an error that the API gives for one of its fields */
const fieldOf: Partial<Record<string, keyof MeetingFormValues>> = {
  'candidate.name': 'name',
  'candidate.email': 'email',
  'candidate.position': 'position',
  title: 'title',
  startAt: 'start',
  endAt: 'end',
  type: 'type',
  status: 'status',
  interviewerIds: 'interviewerIds',
  description: 'notes',
};

const typeOptions = Object.entries(typeLabels).map(([value, label]) => ({ value: value as Meeting['type'], label }));
const statusOptions = (['PENDING', 'CONFIRMED'] satisfies EditableStatus[]).map((value) => ({ value, label: statusLabels[value] }));

const ofCandidate = ({ name, email, position }: Candidate) => ({ name, email, position });

/** Booking the next round of someone who is closed sends the user to their page, with the reason (SPEC 4.3). */
const nextRoundOf = (id: string) => `/meetings/new?candidateId=${id}`;
/** Marks that way from the list or the email, so that Back to such a form still asks */
const TO_CLOSED = { toClosedCandidate: true };
const isToClosed = (state: unknown) => typeof state === 'object' && state !== null && 'toClosedCandidate' in state;

/** In the middle, because the header stays on top of the page on a phone. */
const intoView = { block: 'center', focus: true } as const;

/** The errors to show at fields. Null when the error is not about fields that the form has. */
function fieldErrors(error: Error) {
  if (!(error instanceof ApiError)) return null;
  const isOverlap = error.code === 'CANDIDATE_OVERLAP' || error.code === 'INTERVIEWER_OVERLAP';
  if (isOverlap && error.details.length === 0) return new Map([['start' as const, [errorMessage(error)]]]);
  const errors = new Map<keyof MeetingFormValues, string[]>();
  for (const { field, message } of error.details) {
    const name = fieldOf[field];
    if (name) errors.set(name, [...(errors.get(name) ?? []), message]);
  }
  return errors.size > 0 ? errors : null;
}

export function MeetingForm({ candidate, meeting }: MeetingFormProps) {
  const person = meeting?.candidate ?? candidate;
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const save = useSaveMeeting();
  const reload = useReloadCandidate();
  const isSending = useRef(false);
  /** Who has the email that was entered for a new candidate */
  const owner = save.error instanceof ApiError ? save.error.candidate : undefined;
  const isSaveWaking = useWaking(save.isPending);
  const isReloadWaking = useWaking(reload.isPending, reload.failureReason);
  const waking = isSaveWaking || isReloadWaking;

  const [form] = Form.useForm<MeetingFormValues>();
  const [initial] = useState(() => (meeting ? valuesOf(meeting) : { ...blankValues, ...(candidate && ofCandidate(candidate)) }));
  const values = { ...initial, ...Form.useWatch<Partial<MeetingFormValues> | undefined>([], form) };
  const [picked, setPicked] = useState(person);
  const [isTimeTaken, setIsTimeTaken] = useState(false);

  if (save.isSuccess) return <Navigate to={`/candidates/${save.data.candidate.id}`} replace />;

  const isDirty = hasChanges(values, initial);
  // The stored times of a meeting that crosses midnight do not fit in the form.
  const period = meeting && sameTimes(values, initial) ? meeting : toPeriod(values);
  const isPeriodValid = period !== null && Date.parse(period.startAt) < Date.parse(period.endAt);

  const pick = (chosen: Candidate) => {
    setPicked(chosen);
    if (owner) save.reset();
    form.setFieldsValue(ofCandidate(chosen));
  };

  /** Someone who is closed: the way to reopen them is on their page. */
  const showCandidate = (found: Candidate) => void navigate(nextRoundOf(found.id), { state: TO_CLOSED });

  /**
   * The list may be older than a reopen by someone else. Then they are picked here as usual (SPEC 4.3). Only the last
   * pick counts, and none after another name or once the user has left the form.
   */
  const pickClosed = (found: Candidate) =>
    reload.mutate(found.id, {
      onSuccess: ({ id, name, email, position, outcome }) => (outcome === 'IN_PROGRESS' ? pick : showCandidate)({ id, name, email, position, outcome }),
      onError: (error) => {
        // An expired session goes to Login instead, like everywhere else.
        if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') return;
        // Their page tells why it cannot be shown, and can try again.
        showCandidate(found);
      },
    });

  const takeOwner = (found: Candidate) => {
    // Picked after the one that is loaded again
    reload.reset();
    pick(found);
    // The button disappears, and the keyboard would start again at the top of the page.
    form.focusField('title');
  };

  const forgetErrors = (changed: Partial<MeetingFormValues>) => {
    // antd does this itself for a field that has rules.
    for (const name of ['title', 'interviewerIds', 'notes'] as const) {
      if (name in changed) form.setFields([{ name, errors: [] }]);
    }
    // What the user does meanwhile comes first.
    if ('name' in changed && reload.isPending) reload.reset();
    if ('name' in changed && picked) {
      // Another name is another person.
      setPicked(undefined);
      form.setFieldsValue({ email: '', position: undefined });
    }
    if ('email' in changed && owner) save.reset();
    if (isTimeTaken && ['name', 'date', 'start', 'end', 'interviewerIds'].some((name) => name in changed)) {
      setIsTimeTaken(false);
      form.setFields([{ name: 'start', errors: [] }]);
    }
  };

  const showError = (error: Error) => {
    setIsTimeTaken(error instanceof ApiError && error.code.endsWith('_OVERLAP'));
    if (error instanceof ApiError && error.candidate) {
      form.scrollToField('email', intoView);
      return;
    }
    const errors = fieldErrors(error);
    if (!errors) return;
    form.setFields([...errors].map(([name, messages]) => ({ name, errors: messages })));
    const [first] = errors.keys();
    if (first) form.scrollToField(first, intoView);
  };

  const submit = (complete: MeetingFormValues) => {
    // A fast second Enter comes before the button shows that it is loading. While a candidate loads again, the form does
    // not know yet whether it books them or someone new.
    if (isSending.current || reload.isPending) return;
    isSending.current = true;
    save.mutate(meeting ? { id: meeting.id, changes: toUpdateInput(complete, meeting) } : { create: toCreateInput(complete, picked?.id) }, {
      onError: showError,
      onSettled: () => {
        isSending.current = false;
      },
    });
  };

  // "default" is the first page of this tab, with nothing of the app behind it.
  const goBack = () => void (location.key === 'default' ? navigate(person ? `/candidates/${person.id}` : '/') : navigate(-1));

  const buttons = [
    <Button key="back" block={isMobile} onClick={goBack}>
      Back
    </Button>,
    <Button key="save" type="primary" htmlType="submit" block={isMobile} loading={save.isPending} disabled={(meeting !== undefined && !isDirty) || reload.isPending}>
      {meeting ? 'Save Changes' : 'Book Meeting'}
    </Button>,
  ];

  return (
    <Card styles={{ body: { padding: isMobile ? token.padding : 20 } }}>
      {/* What was entered about the candidate was about someone who exists already. */}
      <LeaveGuard
        when={isDirty}
        onAsk={reload.reset}
        isFreeTo={({ nextLocation, historyAction }) => historyAction === NavigationType.Push && isToClosed(nextLocation.state) && !hasMeetingChanges(values, initial)}
      />
      <Form
        form={form}
        layout="vertical"
        // With null instead of undefined, antd checks an empty time as soon as the date is chosen.
        initialValues={{ ...initial, start: initial.start ?? undefined, end: initial.end ?? undefined }}
        onValuesChange={forgetErrors}
        onFinish={submit}
        scrollToFirstError={intoView}
        requiredMark={(label, { required }) => (
          <>
            {label}
            {required && <span aria-hidden style={{ marginInlineStart: 4, color: token.colorErrorText }}>*</span>}
          </>
        )}
      >
        <Row gutter={20}>
          <Col xs={24} md={12}>
            <Form.Item
              name="name"
              label="Candidate Name"
              extra={!meeting && 'Pick someone from the list, or type a new name to add them.'}
              rules={[
                { required: true, whitespace: true, message: 'Enter a name' },
                { max: 100, message: 'Use at most 100 characters.' },
              ]}
            >
              <CandidateNameInput disabled={meeting !== undefined} onPick={pick} onPickClosed={pickClosed} isLoading={reload.isPending} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="email"
              label="Candidate Email"
              validateTrigger="onBlur"
              rules={[
                { required: true, whitespace: true, message: 'Enter an email' },
                { pattern: EMAIL, transform: (value: string) => value.trim(), message: 'Enter a valid email address' },
              ]}
              validateStatus={owner && 'error'}
              help={
                owner && (
                  <Flex justify="space-between" align="center" gap="small" wrap style={{ paddingBlock: 6 }}>
                    <span>
                      This email belongs to {owner.name} ({positionLabels[owner.position]}).
                      {owner.outcome !== 'IN_PROGRESS' && ` Outcome: ${outcomeLabels[owner.outcome]}.`}
                    </span>
                    {owner.outcome === 'IN_PROGRESS' ? (
                      <Button size={isMobile ? undefined : 'small'} onClick={() => takeOwner(owner)}>
                        Use this candidate
                      </Button>
                    ) : (
                      <Button size={isMobile ? undefined : 'small'} onClick={() => showCandidate(owner)}>
                        View candidate
                      </Button>
                    )}
                  </Flex>
                )
              }
            >
              <Input type="text" inputMode="email" autoComplete="off" maxLength={254} placeholder="alice@example.com" disabled={picked !== undefined} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="position" label="Position" rules={[{ required: true, message: 'Select a position' }]}>
              <Select options={positionOptions} placeholder="Select a position" disabled={picked !== undefined} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="title" label="Title">
              <Input maxLength={200} placeholder="Auto-filled if left blank" />
            </Form.Item>
          </Col>
        </Row>

        <WhenFields values={values} stored={meeting && initial} isTaken={isTimeTaken} />

        <Row gutter={20}>
          <Col xs={24} md={12}>
            <Form.Item name="type" label="Meeting Type" rules={[{ required: true, message: 'Select a meeting type' }]}>
              <Select options={typeOptions} placeholder="Select a meeting type" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="status" label="Status" rules={[{ required: true }]}>
              <Select options={statusOptions} />
            </Form.Item>
          </Col>
        </Row>

        <InterviewersField period={isPeriodValid ? { startAt: period.startAt, endAt: period.endAt } : null} meeting={meeting} />
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={3} maxLength={5000} placeholder="Agenda, location, meeting link..." />
        </Form.Item>

        {save.error && !fieldErrors(save.error) && !owner && (
          <Alert role="alert" showIcon type="error" title={errorMessage(save.error)} style={{ marginBottom: token.margin }} />
        )}
        <Typography.Text type="secondary" role="status" style={{ display: 'block', marginBottom: waking ? token.margin : 0 }}>
          {waking && WAKING_MESSAGE}
        </Typography.Text>
        <Flex vertical={isMobile} justify="end" gap={10}>
          {isMobile ? buttons.toReversed() : buttons}
        </Flex>
      </Form>
    </Card>
  );
}
