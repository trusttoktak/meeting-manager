import { useEffect, useState } from 'react';

/** The value after it has stayed the same for a moment, so that typing does not send a request per letter. */
export function useDebounced<T>(value: T, pause = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), pause);
    return () => clearTimeout(timer);
  }, [value, pause]);
  return settled;
}
