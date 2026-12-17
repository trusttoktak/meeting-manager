import { Alert, Button, Card, Col, DatePicker, Flex, Form, Input, Row, Select, theme, TimePicker, Typography } from 'antd';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { ApiError, errorMessage, WAKING_MESSAGE } from '../../api/errors';
import type { Candidate, Meeting } from '../../api/types';
import { LeaveGuard } from '../../components/LeaveGuard';
import { useWaking } from '../../components/useWaking';
import { DAY, TIME, timezoneNote } from '../../lib/dates';
import { useIsMobile } from '../../theme/useMediaQuery';
import { CandidateNameInput } from '../candidates/CandidateNameInput';
import { outcomeLabels, positionLabels, positionOptions } from '../candidates/labels';
import { blankValues, hasChanges, sameStart, sameTimes, toCreateInput, toPeriod, toUpdateInput, valuesOf } from './form';
import { InterviewersField } from './InterviewersField';
import { statusLabels, typeLabels } from './labels';
import { useSaveMeeting } from './queries';
import type { EditableStatus, MeetingFormValues } from './types';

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

/** In the middle, because the header stays on top of the page on a phone. */
const intoView = { block: 'center', focus: true } as const;

/** Enter opens a date or time field, or takes what was typed. It must not send the form as well. */
const keepEnter = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
};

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
  const isSending = useRef(false);
  /** Who has the email that was entered for a new candidate */
  const owner = save.error instanceof ApiError ? save.error.candidate : undefined;
  const waking = useWaking(save.isPending);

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

  const takeOwner = (found: Candidate) => {
    pick(found);
    // The button disappears, and the keyboard would start again at the top of the page.
    form.focusField('title');
  };

  const forgetErrors = (changed: Partial<MeetingFormValues>) => {
    // antd does this itself for a field that has rules.
    for (const name of ['title', 'interviewerIds', 'notes'] as const) {
      if (name in changed) form.setFields([{ name, errors: [] }]);
    }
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
    // A fast second Enter comes before the button shows that it is loading.
    if (isSending.current) return;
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

  const checkStart = () => {
    const current = form.getFieldsValue();
    const startAt = toPeriod({ ...current, end: current.start })?.startAt;
    const isStored = meeting && sameStart(current, initial);
    return startAt && !isStored && Date.parse(startAt) <= Date.now()
      ? Promise.reject(new Error('Start time must be in the future.'))
      : Promise.resolve();
  };
  const checkEnd = () => {
    const current = form.getFieldsValue();
    const entered = toPeriod(current);
    const isStored = meeting && sameTimes(current, initial);
    return entered && !isStored && entered.endAt <= entered.startAt
      ? Promise.reject(new Error('End time must be after start time.'))
      : Promise.resolve();
  };

  const buttons = [
    <Button key="back" block={isMobile} onClick={goBack}>
      Back
    </Button>,
    <Button key="save" type="primary" htmlType="submit" block={isMobile} loading={save.isPending} disabled={meeting && !isDirty}>
      {meeting ? 'Save Changes' : 'Book Meeting'}
    </Button>,
  ];

  return (
    <Card styles={{ body: { padding: isMobile ? token.padding : 20 } }}>
      <LeaveGuard when={isDirty} />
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
              rules={[
                { required: true, whitespace: true, message: 'Enter a name' },
                { max: 100, message: 'Use at most 100 characters.' },
              ]}
            >
              <CandidateNameInput disabled={meeting !== undefined} onPick={pick} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="email"
              label="Candidate Email"
              validateTrigger="onBlur"
              rules={[
                { required: true, whitespace: true, message: 'Enter an email' },
                { type: 'email', transform: (value: string) => value.trim(), message: 'Enter a valid email address' },
              ]}
              validateStatus={owner && 'error'}
              help={
                owner && (
                  <Flex justify="space-between" align="center" gap="small" wrap style={{ paddingBlock: 6 }}>
                    <span>
                      This email belongs to {owner.name} ({positionLabels[owner.position]}).
                      {owner.outcome !== 'IN_PROGRESS' && ` Outcome: ${outcomeLabels[owner.outcome]}.`}
                    </span>
                    {owner.outcome === 'IN_PROGRESS' && (
                      <Button size={isMobile ? undefined : 'small'} onClick={() => takeOwner(owner)}>
                        Use this candidate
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

        <Typography.Text type="secondary" style={{ display: 'block', marginBottom: token.marginXS }}>
          {timezoneNote()}
        </Typography.Text>
        <Row gutter={isMobile ? 12 : 20} onKeyDown={keepEnter}>
          <Col xs={24} md={8}>
            <Form.Item name="date" label="Date" rules={[{ required: true, message: 'Select a date' }]}>
              <DatePicker format={DAY} needConfirm={false} allowClear={false} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={12} md={8}>
            <Form.Item
              name="start"
              label="Start"
              dependencies={['date']}
              rules={[{ required: true, message: 'Select a start time' }, { validator: checkStart }]}
            >
              <TimePicker format={TIME} needConfirm={false} allowClear={false} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={12} md={8}>
            <Form.Item
              name="end"
              label="End"
              dependencies={['date', 'start']}
              rules={[{ required: true, message: 'Select an end time' }, { validator: checkEnd }]}
              validateStatus={isTimeTaken ? 'error' : undefined}
            >
              <TimePicker format={TIME} needConfirm={false} allowClear={false} aria-invalid={isTimeTaken || undefined} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>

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
