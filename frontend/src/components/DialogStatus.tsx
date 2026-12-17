import { Alert, theme, Typography } from 'antd';
import { errorMessage, WAKING_MESSAGE } from '../api/errors';
import { useWaking } from './useWaking';

/** Above the buttons of a dialog: why it could not be saved, or why it takes so long. */
export function DialogStatus({ error, isPending }: { error: Error | null; isPending: boolean }) {
  const { token } = theme.useToken();
  const waking = useWaking(isPending);
  return (
    <>
      {error && <Alert role="alert" showIcon type="error" title={errorMessage(error)} style={{ marginTop: token.marginSM }} />}
      <Typography.Text type="secondary" role="status" style={{ display: 'block', marginTop: waking ? token.marginSM : 0 }}>
        {waking && WAKING_MESSAGE}
      </Typography.Text>
    </>
  );
}
