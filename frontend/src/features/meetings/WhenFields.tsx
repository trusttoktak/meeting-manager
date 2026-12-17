import { Col, DatePicker, Form, Row, theme, TimePicker, Typography, type DatePickerProps, type TimePickerProps } from 'antd';
import type { Dayjs } from 'dayjs';
import type { KeyboardEvent } from 'react';
import { DAY, TIME, timezoneNote } from '../../lib/dates';
import { useIsMobile } from '../../theme/useMediaQuery';
import { whenErrors } from './form';
import type { MeetingFormValues, WhenErrors } from './types';

interface WhenFieldsProps {
  /** What the form holds now */
  values: MeetingFormValues;
  /** What the meeting has now. It may stay as it is, also when it is over. */
  stored?: MeetingFormValues;
  /** The API says that somebody is busy at this time. */
  isTaken: boolean;
}

interface PickerProps {
  /** Given by Form.Item, like the id and the error of the field */
  value?: Dayjs | null;
  onChange?: (value: Picked) => void;
  isOff: (value: Dayjs) => boolean;
}

/** An array only for pickers of several days, which this form does not have */
type Picked = Dayjs | Dayjs[] | null;

/**
 * antd puts the old value back, without a word, when something is typed that cannot be picked.
 * This passes it on, so that the field keeps it and says what is wrong.
 */
const keepTyped = ({ value, onChange, isOff }: PickerProps) => (typed: Picked) => {
  if (!typed || Array.isArray(typed)) return;
  if (!(value && typed.isSame(value)) && isOff(typed)) onChange?.(typed);
};

function DateInput({ isOff, value, onChange, ...props }: PickerProps & Omit<DatePickerProps, keyof PickerProps>) {
  return (
    <DatePicker
      {...props}
      value={value}
      onChange={onChange}
      onCalendarChange={keepTyped({ value, onChange, isOff })}
      disabledDate={isOff}
      format={DAY}
      needConfirm={false}
      allowClear={false}
      style={{ width: '100%' }}
    />
  );
}

const upTo = (count: number) => Array.from({ length: count }, (_, index) => index);

function TimeInput({ isOff, value, onChange, ...props }: PickerProps & Omit<TimePickerProps, keyof PickerProps>) {
  const disabledTime = (day: Dayjs) => {
    const isMinuteOff = (hour: number, minute: number) => isOff(day.hour(hour).minute(minute));
    return {
      disabledHours: () => upTo(24).filter((hour) => upTo(60).every((minute) => isMinuteOff(hour, minute))),
      // Without an hour when there is none left to pick, such as on a day that is over
      disabledMinutes: (hour?: number) => upTo(60).filter((minute) => hour === undefined || isMinuteOff(hour, minute)),
    };
  };
  return (
    <TimePicker
      {...props}
      value={value}
      onChange={onChange}
      onCalendarChange={keepTyped({ value, onChange, isOff })}
      disabledTime={disabledTime}
      // It would also show a time that cannot be picked.
      previewValue={false}
      format={TIME}
      needConfirm={false}
      allowClear={false}
      style={{ width: '100%' }}
    />
  );
}

/** Enter opens a date or time field, or takes what was typed. It must not send the form as well. */
const keepEnter = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
};

/** The day, the start and the end. What cannot be picked is also what gets an error when it is typed. */
export function WhenFields({ values, stored, isTaken }: WhenFieldsProps) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const form = Form.useFormInstance<MeetingFormValues>();

  const isOff = (field: keyof WhenErrors) => (value: Dayjs) =>
    whenErrors({ ...values, [field]: value }, stored)[field] !== undefined;
  const check = (field: keyof WhenErrors) => ({
    validator: () => {
      const error = whenErrors(form.getFieldsValue(), stored)[field];
      return error ? Promise.reject(new Error(error)) : Promise.resolve();
    },
  });

  return (
    <>
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: token.marginXS }}>
        {timezoneNote()}
      </Typography.Text>
      <Row gutter={isMobile ? 12 : 20} onKeyDown={keepEnter}>
        <Col xs={24} md={8}>
          <Form.Item name="date" label="Date" rules={[{ required: true, message: 'Select a date' }, check('date')]}>
            <DateInput isOff={isOff('date')} />
          </Form.Item>
        </Col>
        <Col xs={12} md={8}>
          <Form.Item name="start" label="Start" dependencies={['date']} rules={[{ required: true, message: 'Select a start time' }, check('start')]}>
            <TimeInput isOff={isOff('start')} />
          </Form.Item>
        </Col>
        <Col xs={12} md={8}>
          <Form.Item
            name="end"
            label="End"
            dependencies={['date', 'start']}
            rules={[{ required: true, message: 'Select an end time' }, check('end')]}
            validateStatus={isTaken ? 'error' : undefined}
          >
            <TimeInput isOff={isOff('end')} aria-invalid={isTaken || undefined} />
          </Form.Item>
        </Col>
      </Row>
    </>
  );
}
