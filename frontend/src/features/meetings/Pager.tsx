import { Button, Flex } from 'antd';
import { useIsMobile } from '../../theme/useMediaQuery';

interface PagerProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function Pager({ page, totalPages, onChange }: PagerProps) {
  const isMobile = useIsMobile();
  return (
    <Flex component="nav" aria-label="Pages" align="center" justify={isMobile ? 'space-between' : 'end'} gap={14} style={{ marginTop: 8 }}>
      <Button size="small" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ‹ Prev
      </Button>
      <span role="status">{isMobile ? `${page} of ${totalPages}` : `Page ${page} of ${totalPages}`}</span>
      <Button size="small" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next ›
      </Button>
    </Flex>
  );
}
