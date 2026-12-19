import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** CoinRush uses `/game/*`. Also block `/games/*` if routes are added later. */
const GAME_PATH_PREFIXES = ['/game/', '/games/'] as const;

const MONETAG_SCRIPT_ID = 'monetag-inpage';

const INLINE_TAG = `(function(s){s.dataset.zone='10785700',s.src='https://nap5k.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))`;

function isGamePage(pathname: string): boolean {
  return GAME_PATH_PREFIXES.some((p) => pathname.startsWith(p));
}

function removeMonetagScript(): void {
  try {
    const existing = document.getElementById(MONETAG_SCRIPT_ID);
    if (existing) existing.remove();
  } catch {
    /* Monetag teardown must not surface to console */
  }
}

function ensureMonetagScript(): void {
  try {
    if (document.getElementById(MONETAG_SCRIPT_ID)) return;
    const script = document.createElement('script');
    script.id = MONETAG_SCRIPT_ID;
    script.textContent = INLINE_TAG;
    document.head.appendChild(script);
  } catch {
    /* Injection is best-effort only */
  }
}

/**
 * In-page push: load on all non-game routes (landing, auth, dashboard, shop, etc.).
 * Removed immediately when entering any `/game/*` or `/games/*` route.
 */
export function useMonetag(): void {
  const location = useLocation();

  useEffect(() => {
    try {
      if (isGamePage(location.pathname)) {
        removeMonetagScript();
        return;
      }
      ensureMonetagScript();
    } catch {
      /* ignore */
    }
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      removeMonetagScript();
    };
  }, []);
}
