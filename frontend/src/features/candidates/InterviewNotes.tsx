import { Alert, Button, Card, Flex, Form, Input, theme, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { errorMessage, WAKING_MESSAGE } from '../../api/errors';
import type { CandidateDetail } from '../../api/types';
import { useWaking } from '../../components/useWaking';
import { formatDateTime, formatDay } from '../../lib/dates';
import { useIsMobile } from '../../theme/useMediaQuery';
import { Can } from '../auth/Can';
import { useAuth } from '../auth/useAuth';
import { useSaveNotes } from './queries';

interface InterviewNotesProps {
  candidate: CandidateDetail;
  /** Whether something would be lost by leaving the page */
  onDirtyChange: (isDirty: boolean) => void;
}

/**
 * One text per person about the candidate. Everyone edits their own and reads those of the others (SPEC 4.4). A user
 * without candidate:update-notes reads their own too, with no way to save that the API would refuse (SPEC 5).
 */
export function InterviewNotes({ candidate: { id, notes }, onDirtyChange }: InterviewNotesProps) {
  const { token } = theme.useToken();
  const isMobile = useIsMobile();
  const { user, can } = useAuth();
  const canWrite = can('candidate:update-notes');
  const { mutate, isPending, error } = useSaveNotes(id);
  const waking = useWaking(isPending);
  const own = notes.find(({ author }) => author.id === user.id);
  const saved = own?.body ?? '';
  const others = notes.filter(({ author }) => author.id !== user.id);
  /** What the user is writing. Undefined while that is the same as what is saved. */
  const [draft, setDraft] = useState<string>();
  const text = draft ?? saved;
  const isDirty = text.trim() !== saved;

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  const save = () => {
    if (isPending || !isDirty) return;
    // What was typed while it was being saved stays.
    mutate(text.trim(), { onSuccess: () => setDraft((latest) => (latest === text ? undefined : latest)) });
  };

  return (
    <Card styles={{ body: { padding: isMobile ? token.padding : 20 } }}>
      <Form layout="vertical" onFinish={save}>
        <Form.Item label="My notes" htmlFor="my-notes" style={{ marginBottom: token.marginSM }}>
          <Input.TextArea
            id="my-notes"
            autoSize={{ minRows: 3, maxRows: 12 }}
            maxLength={5000}
            readOnly={!canWrite}
            value={text}
            onChange={(event) => setDraft(event.target.value)}
          />
        </Form.Item>
        {error && <Alert role="alert" showIcon type="error" title={errorMessage(error)} style={{ marginBottom: token.marginSM }} />}
        <Flex align="center" justify="end" gap="small" wrap>
          {/* Tells that what is in the field is stored (SPEC 4.4) */}
          {own && <Typography.Text type="secondary">{`Last saved ${formatDateTime(own.updatedAt)}`}</Typography.Text>}
          <Typography.Text type="secondary" role="status">
            {waking && WAKING_MESSAGE}
          </Typography.Text>
          <Can permission="candidate:update-notes">
            <Button htmlType="submit" block={isMobile} loading={isPending} disabled={!isDirty}>
              Save Notes
            </Button>
          </Can>
        </Flex>
      </Form>
      {others.length > 0 && (
        <Flex component="ul" aria-label="Notes of others" vertical gap={token.marginSM} style={{ margin: `${token.margin}px 0 0`, padding: 0, listStyle: 'none' }}>
          {others.map(({ author, body, updatedAt }) => (
            <li key={author.id} style={{ paddingTop: token.paddingSM, borderTop: `1px solid ${token.colorBorderSecondary}`, overflowWrap: 'anywhere' }}>
              <Flex align="baseline" gap="small" wrap>
                <Typography.Text strong>{author.name}</Typography.Text>
                <Typography.Text type="secondary">{formatDay(updatedAt)}</Typography.Text>
              </Flex>
              <div style={{ whiteSpace: 'pre-wrap' }}>{body}</div>
            </li>
          ))}
        </Flex>
      )}
    </Card>
  );
}
