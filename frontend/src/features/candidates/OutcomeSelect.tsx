import { Select, theme, Typography } from 'antd';
import { useEffect } from 'react';
import { errorMessage, WAKING_MESSAGE } from '../../api/errors';
import type { Candidate } from '../../api/types';
import { useWaking } from '../../components/useWaking';
import { outcomeLabels } from './labels';
import { useSetOutcome } from './queries';

interface OutcomeSelectProps {
  candidate: Candidate;
  /** R13: such a candidate cannot be closed. */
  hasOpenMeetings: boolean;
}

const outcomes = Object.entries(outcomeLabels).map(([value, label]) => ({ value: value as Candidate['outcome'], label }));

export function OutcomeSelect({ candidate: { id, outcome }, hasOpenMeetings }: OutcomeSelectProps) {
  const { token } = theme.useToken();
  const { mutate, isPending, variables, error, reset } = useSetOutcome(id);
  const waking = useWaking(isPending);

  // The meetings that were in the way are gone, and so is the reason that is shown.
  useEffect(() => {
    if (!hasOpenMeetings) reset();
  }, [hasOpenMeetings, reset]);

  return (
    <div>
      <Select
        aria-label="Outcome"
        prefix="Outcome:"
        options={outcomes.map((option) => ({ ...option, disabled: hasOpenMeetings && option.value !== 'IN_PROGRESS' }))}
        value={isPending ? variables : outcome}
        loading={isPending}
        onChange={(chosen) => {
          if (!isPending) mutate(chosen);
        }}
        popupMatchSelectWidth={false}
        popupRender={(list) => (
          <>
            {list}
            {hasOpenMeetings && (
              <Typography.Text type="secondary" style={{ display: 'block', maxWidth: 260, padding: `${token.paddingXXS}px ${token.paddingSM}px` }}>
                This candidate still has meetings that have not ended.
              </Typography.Text>
            )}
          </>
        )}
        style={{ width: '100%', minWidth: 190 }}
      />
      {error && (
        <Typography.Text type="danger" role="alert" style={{ display: 'block', maxWidth: 260 }}>
          {errorMessage(error)}
        </Typography.Text>
      )}
      <Typography.Text type="secondary" role="status" style={{ display: 'block', maxWidth: 260 }}>
        {waking && WAKING_MESSAGE}
      </Typography.Text>
    </div>
  );
}
