import React, { useEffect, useRef } from 'react';

interface AdSlotProps {
  enabled: boolean;
  slotId?: string;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export const AdSlot: React.FC<AdSlotProps> = ({ enabled, slotId, className = '' }) => {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !slotId || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore AdSense errors (e.g. ad blocker or script not yet loaded)
    }
  }, [enabled, slotId]);

  if (!enabled || !slotId) return null;

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 my-6 ${className}`}>
      <div className="bg-white/80 border border-slate-100 rounded-2xl p-2 text-center overflow-hidden shadow-sm">
        <span className="block text-[9px] font-bold uppercase tracking-widest text-slate-300 mb-1">
          Sponsored
        </span>
        <ins
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client="ca-pub-1880209350657938"
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </div>
  );
};
