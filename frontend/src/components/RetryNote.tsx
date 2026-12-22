import { Button, Flex, Typography } from 'antd';
import type { Ref } from 'react';
import { useIsMobile } from '../theme/useMediaQuery';

/** For a part of a page that could not be loaded */
export function RetryNote({ text, onRetry, buttonRef }: { text: string; onRetry: () => void; buttonRef?: Ref<HTMLButtonElement> }) {
  const isMobile = useIsMobile();
  return (
    <Flex align="center" gap="small" wrap style={{ paddingBlock: 6 }}>
      <Typography.Text type="danger" role="alert">
        {text}
      </Typography.Text>
      <Button ref={buttonRef} size={isMobile ? undefined : 'small'} onClick={onRetry}>
        Try again
      </Button>
    </Flex>
  );
}
