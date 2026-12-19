import React, { useEffect, useState } from 'react';
import { AnnouncementConfig } from '../types';

interface AnnouncementDisplayProps {
  announcement?: AnnouncementConfig;
  followPopupClosed: boolean;
}

export const AnnouncementDisplay: React.FC<AnnouncementDisplayProps> = ({
  announcement,
  followPopupClosed,
}) => {
  const [isReady, setIsReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!announcement || !announcement.enabled || !announcement.message.trim()) {
      setIsReady(false);
      return;
    }

    const dismissKey = `det_dismissed_ann_${announcement.updatedAt || 'v1'}`;
    if (localStorage.getItem(dismissKey) === '1') {
      setDismissed(true);
      setIsReady(false);
      return;
    }

    setDismissed(false);

    if (announcement.timing === 'immediate') {
      setIsReady(true);
      return;
    }

    if (announcement.timing === 'after_instagram') {
      if (followPopupClosed) {
        const t = setTimeout(() => setIsReady(true), 250);
        return () => clearTimeout(t);
      } else {
        setIsReady(false);
      }
      return;
    }

    if (announcement.timing === 'delay_5s') {
      setIsReady(false);
      const t = setTimeout(() => setIsReady(true), 5000);
      return () => clearTimeout(t);
    }
  }, [announcement, followPopupClosed]);

  if (!announcement || !announcement.enabled || !announcement.message.trim() || dismissed || !isReady) {
    return null;
  }

  const handleDismiss = () => {
    const dismissKey = `det_dismissed_ann_${announcement.updatedAt || 'v1'}`;
    localStorage.setItem(dismissKey, '1');
    setDismissed(true);
  };

  const hasLink = Boolean(announcement.link && announcement.link.trim());
  const ctaLabel = announcement.buttonText?.trim() || 'Check Now';

  // 1. TOP BANNER
  if (announcement.placement === 'top') {
    return (
      <div className="bg-slate-900 text-white px-4 py-2.5 text-xs sm:text-sm border-b border-slate-800 relative z-20">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 pr-8 text-center flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-600 text-[10px] font-black uppercase tracking-wider">
            <i className="fa-solid fa-bullhorn"></i>
            {announcement.title || 'Announcement'}
          </span>
          <span className="font-medium text-slate-100">{announcement.message}</span>
          {hasLink && (
            <a
              href={announcement.link}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1 rounded-full bg-white text-slate-900 font-black text-[11px] hover:bg-blue-50 transition-colors"
            >
              {ctaLabel}
            </a>
          )}
        </div>
        <button
          onClick={handleDismiss}
          aria-label="Close announcement"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
        >
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>
    );
  }

  // 2. BOTTOM BAR
  if (announcement.placement === 'bottom') {
    return (
      <div className="fixed bottom-[86px] md:bottom-5 left-4 right-4 z-50 max-w-2xl mx-auto animate-in slide-in-from-bottom-6 duration-300">
        <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-4 shadow-2xl border border-slate-700 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0 text-sm">
              <i className="fa-solid fa-bullhorn"></i>
            </div>
            <div className="min-w-0">
              {announcement.title && (
                <h4 className="font-black text-xs uppercase tracking-wider text-blue-400">
                  {announcement.title}
                </h4>
              )}
              <p className="text-xs sm:text-sm text-slate-100 font-medium leading-snug">
                {announcement.message}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hasLink && (
              <a
                href={announcement.link}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-2 rounded-xl text-xs font-black transition-colors"
              >
                {ctaLabel}
              </a>
            )}
            <button
              onClick={handleDismiss}
              aria-label="Close announcement"
              className="text-slate-400 hover:text-white p-1.5"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. SIDE FLOATING CARD (Bottom-left so it never overlaps AIAssistant on bottom-right)
  if (announcement.placement === 'side') {
    return (
      <div className="fixed bottom-[96px] md:bottom-6 left-4 sm:left-6 z-50 w-[calc(100vw-2rem)] max-w-xs animate-in slide-in-from-left-6 duration-300">
        <div className="bg-white rounded-3xl p-5 shadow-2xl border border-blue-100 relative">
          <button
            onClick={handleDismiss}
            aria-label="Close announcement"
            className="absolute top-3 right-3 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-xs"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
          <div className="flex items-center gap-2.5 mb-2 pr-6">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xs shrink-0">
              <i className="fa-solid fa-bullhorn"></i>
            </div>
            <h4 className="font-black text-slate-900 text-sm leading-tight">
              {announcement.title || 'Announcement'}
            </h4>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed mb-3">
            {announcement.message}
          </p>
          {hasLink && (
            <a
              href={announcement.link}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-xs font-black transition-colors"
            >
              {ctaLabel}
            </a>
          )}
        </div>
      </div>
    );
  }

  // 4. POPUP MODAL
  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-7 sm:p-8 text-center">
          <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center text-2xl mx-auto mb-4 shadow-lg shadow-blue-200">
            <i className="fa-solid fa-bullhorn"></i>
          </div>
          <h3 className="text-xl font-black text-slate-900 mb-2">
            {announcement.title || 'Announcement'}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            {announcement.message}
          </p>
          <div className="flex flex-col gap-2.5">
            {hasLink && (
              <a
                href={announcement.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleDismiss}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl text-sm font-black shadow-lg shadow-blue-200 transition-all"
              >
                {ctaLabel}
              </a>
            )}
            <button
              onClick={handleDismiss}
              className="w-full py-2.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
