import { useCallback, useSyncExternalStore } from 'react';

export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

/** Below antd's `md` breakpoint (SPEC 4.8) */
export const useIsMobile = () => useMediaQuery('(max-width: 767.98px)');

/** From antd's `md` breakpoint to below `lg`: 768–991px (SPEC 4.8) */
export const useIsTablet = () => useMediaQuery('(min-width: 768px) and (max-width: 991.98px)');
