import { useCallback, useState } from 'react';
import { AdBanner } from '../ui/AdBanner';

const SESSION_BOTTOM_DISMISSED = 'coinrush_bj_bottom_ad_dismissed';

/** Blackjack mobil alt banner — sessionStorage ile kapatma (sekme kapanınca sıfırlanır). */
export function useBlackjackMobileBottomAdState() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_BOTTOM_DISMISSED) === '1';
    } catch {
      return false;
    }
  });

  const dismissBottomAd = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_BOTTOM_DISMISSED, '1');
    } catch {
      /* ignore */
    }
    setDismissed(true);
  }, []);

  return { bottomAdDismissed: dismissed, dismissBottomAd };
}

/**
 * Masa sütunu `max-w-lg` (32rem); yan bantlar yalnızca lg+ ve yalnızca bu boşlukta.
 */
export function BlackjackMonetagSideRails() {
  return (
    <>
      <div
        className="pointer-events-none fixed inset-y-0 left-0 z-30 hidden w-[max(0px,calc((100vw-32rem)/2))] lg:flex lg:items-center lg:justify-end lg:pr-3"
        aria-hidden
      >
        <div className="pointer-events-auto">
          <AdBanner width={160} height={600} position="left" showLabel />
        </div>
      </div>
      <div
        className="pointer-events-none fixed inset-y-0 right-0 z-30 hidden w-[max(0px,calc((100vw-32rem)/2))] lg:flex lg:items-center lg:justify-start lg:pl-3"
        aria-hidden
      >
        <div className="pointer-events-auto">
          <AdBanner width={160} height={600} position="right" showLabel />
        </div>
      </div>
    </>
  );
}

export function BlackjackMobileBottomAd({
  dismissed,
  onDismiss,
}: {
  dismissed: boolean;
  onDismiss: () => void;
}) {
  if (dismissed) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 flex justify-center px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 lg:hidden pointer-events-auto bg-gradient-to-t from-black/80 to-transparent"
      role="complementary"
      aria-label="Reklam"
    >
      <div className="relative w-[320px] max-w-full">
        <button
          type="button"
          onClick={onDismiss}
          className="absolute -right-1 -top-1 z-[60] flex h-7 w-7 items-center justify-center rounded-full border border-[#2A3550] bg-[#1C2538] text-lg leading-none text-gray-300 hover:bg-[#252f45]"
          aria-label="Reklamı kapat"
        >
          ×
        </button>
        <AdBanner width={320} height={50} position="bottom" className="w-full" />
      </div>
    </div>
  );
}
