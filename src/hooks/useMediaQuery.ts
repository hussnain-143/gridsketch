'use client';

import { useSyncExternalStore } from 'react';

/**
 * Reactive `window.matchMedia` with a server snapshot, so a layout branch can
 * be mounted for exactly one breakpoint instead of rendering both and hiding
 * one with CSS — which doubled every canvas draw and card render.
 */
export function useMediaQuery(query: string, serverDefault = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverDefault
  );
}

/** Tailwind `md` breakpoint — where the studio switches from the phone sheet UI to the desktop layouts. */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 768px)', true);
}
