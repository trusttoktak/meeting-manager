import { Button, Flex, Typography } from 'antd';
import type { Ref } from 'react';
import { useIsMobile } from '../theme/useMediaQuery';

/**
 * For a part of a page that could not be loaded. `of` tells the button apart from those of other cards on the page,
 * after the text shown (SPEC 4, every page).
 */
export function RetryNote({ text, onRetry, buttonRef, of }: { text: string; onRetry: () => void; buttonRef?: Ref<HTMLButtonElement>; of?: string }) {
  const isMobile = useIsMobile();
  return (
    <Flex align="center" gap="small" wrap style={{ paddingBlock: 6 }}>
      <Typography.Text type="danger" role="alert">
        {text}
      </Typography.Text>
      <Button ref={buttonRef} size={isMobile ? undefined : 'small'} onClick={onRetry} aria-label={of && `Try again: ${of}`}>
        Try again
      </Button>
    </Flex>
  );
}
