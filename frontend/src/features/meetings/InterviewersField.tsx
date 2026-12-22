import { CloseOutlined, ExclamationCircleFilled } from '@ant-design/icons';
import { Flex, Form, Select, Tag, theme, Typography, type RefSelectProps } from 'antd';
import { useRef } from 'react';
import { WAKING_MESSAGE } from '../../api/errors';
import type { Meeting } from '../../api/types';
import { RetryNote } from '../../components/RetryNote';
import { useTryAgain } from '../../components/useTryAgain';
import { useWaking } from '../../components/useWaking';
import { useIsMobile } from '../../theme/useMediaQuery';
import { useAvailability, useInterviewers } from './queries';
import type { MeetingFormValues, Period } from './types';

interface InterviewersFieldProps {
  /** When the meeting is. Null until the form has a day and times that make sense. */
  period: Period | null;
  /** The meeting being edited */
  meeting?: Meeting;
}

/** What the API accepts */
const MAX_INTERVIEWERS = 10;

export function InterviewersField({ period, meeting }: InterviewersFieldProps) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const select = useRef<RefSelectProps>(null);
  const everyone = useInterviewers();
  const availability = useAvailability(period, meeting?.id);
  // Each with its own reason: one may have failed for good while the other is asked.
  const isEveryoneWaking = useWaking(everyone.isFetching, everyone.failureReason);
  const isAvailabilityWaking = useWaking(availability.isFetching, availability.failureReason);
  const waking = isEveryoneWaking || isAvailabilityWaking;
  // Who is busy at the new time is not known yet, and a busy one cannot be chosen (SPEC 4.3).
  const isChecking = period !== null && availability.isPending;

  const active = everyone.data?.data ?? [];
  // Someone whose account was disabled later is only known from the meeting, and may stay in it (SPEC 4.3).
  const former = (meeting?.interviewers ?? []).filter(({ id }) => !active.some((person) => person.id === id));
  const freeById = new Map(availability.data?.data.map(({ id, available }) => [id, available]));
  const people = new Map(
    [...active, ...former].map(({ id, name, email }) => [
      id,
      {
        name,
        email,
        isBusy: freeById.get(id) === false,
        // Said, as nobody new can be chosen meanwhile
        status: freeById.has(id) ? (freeById.get(id) ? 'Available' : 'Busy') : isChecking ? 'Checking' : null,
        isDisabled: everyone.data !== undefined && !active.some((person) => person.id === id),
      },
    ]),
  );

  // SPEC 4.8: 44px to tap on a phone
  const removeStyle = isMobile ? { justifyContent: 'center', flex: 'none', width: 44, height: 44, marginBlock: -1, marginInlineEnd: -token.paddingXS } : undefined;
  const failed = [everyone, availability].filter(({ isError }) => isError);
  const { ref, onClick } = useTryAgain(
    { isFetching: everyone.isFetching || availability.isFetching, refetch: () => failed.forEach(({ refetch }) => void refetch()) },
    () => select.current?.nativeElement.querySelector('input'),
  );
  const retry = failed.length > 0 && <RetryNote text="Couldn't load interviewers" onRetry={onClick} buttonRef={ref} />;

  return (
    <>
      <Form.Item noStyle shouldUpdate={(before: MeetingFormValues, after: MeetingFormValues) => before.interviewerIds !== after.interviewerIds}>
        {({ getFieldValue }) => {
          const chosen = getFieldValue('interviewerIds') as string[];
          const options = [...people].map(([value, { name, email, status, isBusy, isDisabled }]) => ({
            value,
            label: [name, email, ...(isDisabled ? ['Disabled'] : status ? [status] : [])].join(' · '),
            searchText: `${name} ${email}`.toLowerCase(),
            // A disabled option could not be taken out again.
            disabled: (isBusy || isChecking) && !chosen.includes(value),
          }));
          return (
            <Form.Item name="interviewerIds" label="Interviewers" extra={!waking && retry}>
              <Select
                ref={select}
                mode="multiple"
                maxCount={MAX_INTERVIEWERS}
                loading={everyone.isPending || isChecking}
                options={options}
                showSearch={{ filterOption: (text, option) => option?.searchText.includes(text.trim().toLowerCase()) ?? false }}
                optionRender={({ value }) => {
                  const person = people.get(String(value));
                  if (!person) return null;
                  const { name, email, status, isDisabled } = person;
                  return (
                    <Flex justify="space-between" align="center" gap="small">
                      <span style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                        {name} · {email}
                      </span>
                      {(isDisabled || status) && (
                        <Tag variant="outlined" color={!isDisabled && status === 'Available' ? 'success' : undefined} style={{ margin: 0 }}>
                          {isDisabled ? 'Disabled' : status}
                        </Tag>
                      )}
                    </Flex>
                  );
                }}
                tagRender={({ value, onClose }) => {
                  const person = people.get(String(value));
                  const name = person?.name ?? '…';
                  const note = person?.isDisabled ? 'Disabled' : person?.isBusy ? 'Busy' : null;
                  // Names can be the same, as in the list, which shows the email for that (SPEC 4.3).
                  const who = person ? `${name} · ${person.email}` : name;
                  return (
                    <Tag
                      title={person?.isDisabled ? `${name} (disabled)` : person?.isBusy ? `${name} is busy at this time` : name}
                      color={person?.isBusy ? 'warning' : undefined}
                      icon={person?.isBusy && <ExclamationCircleFilled aria-hidden />}
                      closable={{ closeIcon: <CloseOutlined style={removeStyle} />, 'aria-label': `Remove ${who}` }}
                      onClose={onClose}
                      // Otherwise the list opens when someone is taken out.
                      onMouseDown={(event) => event.preventDefault()}
                      style={{
                        margin: '2px 4px 2px 0',
                        fontSize: 'inherit',
                        display: 'inline-flex',
                        alignItems: 'center',
                        lineHeight: '26px',
                        maxWidth: '100%',
                        whiteSpace: 'normal',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {note ? `${name} · ${note}` : name}
                    </Tag>
                  );
                }}
              />
            </Form.Item>
          );
        }}
      </Form.Item>
      {/* Always there, so that a screen reader notices the text that appears in it. */}
      <Typography.Text type="secondary" role="status" style={{ display: 'block', marginBottom: waking ? token.margin : 0 }}>
        {waking && WAKING_MESSAGE}
      </Typography.Text>
    </>
  );
}
