import { Form, Input, Radio, theme, Typography } from 'antd';
import type { FeedbackInput, Meeting } from '../../api/types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FormDialog } from '../../components/FormDialog';
import { formatPeriodWithOffset } from '../../lib/dates';
import { useAddFeedback, useCancelMeeting, useDeleteMeeting } from './queries';

interface MeetingDialogProps {
  meeting: Meeting;
  onClosed: () => void;
}

function WhichMeeting({ meeting: { title, startAt, endAt } }: { meeting: Meeting }) {
  const { token } = theme.useToken();
  return (
    <div style={{ marginTop: token.marginSM, overflowWrap: 'anywhere' }}>
      <Typography.Text strong>{title}</Typography.Text>
      <br />
      <Typography.Text type="secondary">{formatPeriodWithOffset(startAt, endAt)}</Typography.Text>
    </div>
  );
}

export function CancelMeetingDialog({ meeting, onClosed }: MeetingDialogProps) {
  return (
    <ConfirmDialog title="Cancel this meeting?" okText="Cancel Meeting" cancelText="Keep Meeting" action={useCancelMeeting(meeting.id)} onClosed={onClosed}>
      <Typography.Text type="secondary">It will move to History as Cancelled. This can&apos;t be undone.</Typography.Text>
      <WhichMeeting meeting={meeting} />
    </ConfirmDialog>
  );
}

export function DeleteMeetingDialog({ meeting, onClosed }: MeetingDialogProps) {
  return (
    <ConfirmDialog title="Delete this meeting?" okText="Delete" cancelText="Keep Meeting" action={useDeleteMeeting(meeting.id)} onClosed={onClosed}>
      <Typography.Text type="secondary">The meeting and its feedback will be permanently removed.</Typography.Text>
      <WhichMeeting meeting={meeting} />
    </ConfirmDialog>
  );
}

type FeedbackValues = Partial<FeedbackInput> & Pick<FeedbackInput, 'comment'>;
const noFeedback: FeedbackValues = { rating: undefined, comment: '' };
const ratings = [1, 2, 3, 4, 5];

export function FeedbackDialog({ meeting, onClosed, onDirtyChange }: MeetingDialogProps & { onDirtyChange: (isDirty: boolean) => void }) {
  const { token } = theme.useToken();
  const [form] = Form.useForm<FeedbackValues>();
  const { mutateAsync, isPending, error } = useAddFeedback(meeting.id);
  return (
    <FormDialog
      title="Add Feedback"
      okText="Save Feedback"
      form={form}
      initialValues={noFeedback}
      onSubmit={({ rating = 0, comment }) => mutateAsync({ rating, comment: comment.trim() })}
      isPending={isPending}
      error={error}
      onDirtyChange={onDirtyChange}
      onClosed={onClosed}
    >
      <Typography.Paragraph type="secondary" style={{ overflowWrap: 'anywhere' }}>
        {meeting.candidate.name} · {meeting.title}
      </Typography.Paragraph>
      <Form.Item name="rating" label="Rating" rules={[{ required: true, message: 'Choose a rating' }]}>
        <Radio.Group aria-label="Rating" buttonStyle="solid" style={{ display: 'flex', gap: token.marginXS }}>
          {ratings.map((rating) => (
            // Alone in its span, a button gets round corners on both sides.
            <span key={rating}>
              <Radio.Button value={rating}>{rating}</Radio.Button>
            </span>
          ))}
        </Radio.Group>
      </Form.Item>
      <Form.Item
        name="comment"
        label="Comment"
        rules={[{ required: true, whitespace: true, message: 'Enter a comment' }]}
      >
        <Input.TextArea rows={4} maxLength={5000} />
      </Form.Item>
    </FormDialog>
  );
}
