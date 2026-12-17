import type { ReactNode } from 'react';
import { PageContainer } from './PageContainer';

/** The main area of a page. Each screen has exactly one. */
export function PageMain({ children }: { children: ReactNode }) {
  return (
    <main>
      <PageContainer>{children}</PageContainer>
    </main>
  );
}
