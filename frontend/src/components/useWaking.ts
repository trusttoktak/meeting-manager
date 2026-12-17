import { useEffect, useState } from 'react';
import { isWakingError, LONG_WAIT } from '../api/errors';

/** True while a request is taking so long that the server is probably waking up (SPEC 10). */
export function useWaking(pending: boolean, failureReason: Error | null = null) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), LONG_WAIT);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);

  return pending && (slow || isWakingError(failureReason));
}
