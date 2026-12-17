import { FileSearchOutlined } from '@ant-design/icons';
import { LinkButton } from '../components/LinkButton';
import { StateCard } from '../components/StateCard';

/** For unknown paths, and for candidates and meetings that were deleted. */
export function NotFoundPage() {
  return (
    <StateCard
      icon={<FileSearchOutlined />}
      title="Page not found"
      description="It may have been deleted, or the link is wrong."
      action={
        <LinkButton type="primary" to="/">
          Back to Dashboard
        </LinkButton>
      }
    />
  );
}
