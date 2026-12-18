import type { ReactNode } from 'react';

/** Read by a screen reader, and not shown. Tells what a mark or a color tells the eye. */
export function ScreenReaderText({ children }: { children: ReactNode }) {
  return (
    <span style={{ position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>
      {children}
    </span>
  );
}
