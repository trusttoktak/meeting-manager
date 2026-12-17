import { CloseCircleFilled } from '@ant-design/icons';
import { Button } from 'antd';
import { PageMain } from '../components/PageMain';
import { StateCard } from '../components/StateCard';

/** Replaces React Router's own error page, which shows raw messages. */
export function CrashPage() {
  return (
    <PageMain>
      <StateCard
        role="alert"
        icon={<CloseCircleFilled />}
        danger
        title="Something went wrong"
        description="Reload the page to continue."
        action={<Button onClick={() => window.location.reload()}>Reload</Button>}
      />
    </PageMain>
  );
}
