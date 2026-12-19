/** Monetag display (banner) zone — nap5k loader */
export const MONETAG_BANNER_ZONE = '10785700';
const SCRIPT_SRC = 'https://nap5k.com/tag.min.js';

let loadPromise: Promise<void> | null = null;

/**
 * Tek seferlik Monetag banner script’i (data-zone ile).
 */
export function ensureMonetagBannerScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();

  const existing = document.querySelector<HTMLScriptElement>(
    `script[src="${SCRIPT_SRC}"][data-zone="${MONETAG_BANNER_ZONE}"]`,
  );
  if (existing) return Promise.resolve();

  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.dataset.zone = MONETAG_BANNER_ZONE;
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loadPromise = null;
      reject(new Error('Monetag banner script failed to load'));
    };
    document.body.appendChild(s);
  });

  return loadPromise;
}
