import { useEffect, useState } from 'react';

const INTERVAL = 30_000;

/** The time in milliseconds, kept up to date for a page that stays open while a meeting starts or ends. */
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), INTERVAL);
    return () => clearInterval(timer);
  }, []);
  return now;
}
