import { useEffect, useState } from 'react';

const PAUSE = 300;

/** The text in the search field. Starts the search after a pause in typing, and follows the address when that changes by itself. */
export function useSearchText(q: string, onSearch: (q: string) => void) {
  const [text, setText] = useState(q);
  const [sent, setSent] = useState(q);
  const [seen, setSeen] = useState(q);

  if (q !== seen) {
    setSeen(q);
    // Not our own search arriving in the address, but something like the Back button
    if (q !== sent) {
      setText(q);
      setSent(q);
    }
  }

  useEffect(() => {
    const search = text.trim();
    if (search === sent) return;
    const timer = setTimeout(() => {
      setSent(search);
      onSearch(search);
    }, PAUSE);
    return () => clearTimeout(timer);
  }, [text, sent, onSearch]);

  return [text, setText] as const;
}
