import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ContentItem, EpisodeMatch } from '../types';

interface EpisodeMatchCardProps {
  episodes: EpisodeMatch[];
  catalogItems: ContentItem[];
  query?: string;
  onOpenCatalogItem?: (item: ContentItem) => void;
  onSuggestCorrection?: (episode: EpisodeMatch) => void;
}

function getConfidenceStyle(confidence: number) {
  if (confidence >= 80) {
    return {
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      bar: 'bg-emerald-500',
      label: 'High Match',
    };
  }
  if (confidence >= 65) {
    return {
      badge: 'bg-amber-100 text-amber-800 border-amber-200',
      bar: 'bg-amber-500',
      label: 'Likely Match',
    };
  }
  return {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    bar: 'bg-slate-400',
    label: 'Possible Match',
  };
}

function getVerificationBadge(ep: EpisodeMatch) {
  const status = ep.verificationStatus || (ep.source === 'ai_estimate' ? 'ai_estimate' : 'verified');
  switch (status) {
    case 'community_verified':
      return {
        label: 'Community Verified',
        cls: 'bg-teal-50 text-teal-700 border-teal-200',
        icon: 'fa-users-check',
      };
    case 'verified':
      return {
        label: 'Verified DB',
        cls: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: 'fa-circle-check',
      };
    case 'year_mapped':
      return {
        label: 'Year-Based Estimate',
        cls: 'bg-amber-50 text-amber-800 border-amber-300',
        icon: 'fa-triangle-exclamation',
      };
    default:
      return {
        label: 'AI Estimate',
        cls: 'bg-purple-50 text-purple-700 border-purple-200',
        icon: 'fa-wand-magic-sparkles',
      };
  }
}

export const EpisodeMatchCard: React.FC<EpisodeMatchCardProps> = ({
  episodes,
  catalogItems,
  query = '',
  onOpenCatalogItem,
  onSuggestCorrection,
}) => {
  const [helpfulSent, setHelpfulSent] = useState<Record<string, boolean>>({});

  if (!episodes || episodes.length === 0) return null;

  const catalogMap = new Map<string, ContentItem>(catalogItems.map((c) => [c.id, c]));

  const handleHelpful = async (ep: EpisodeMatch, key: string) => {
    if (helpfulSent[key]) return;
    setHelpfulSent((prev) => ({ ...prev, [key]: true }));
    try {
      await addDoc(collection(db, 'episode_feedback'), {
        episodeId: ep.id || '',
        episodeTitle: ep.title,
        query,
        feedbackType: 'helpful',
        status: 'approved',
        createdAt: serverTimestamp(),
      });
    } catch {
      // Keep UI optimistic & non-blocking
    }
  };

  return (
    <div className="mb-12">
      <div className="flex items-center gap-3 mb-5">
        <span className="text-[11px] font-black text-indigo-700 uppercase tracking-[0.2em] bg-indigo-50 px-4 py-2 rounded-full border border-indigo-200 shadow-sm flex items-center gap-2">
          <i className="fa-solid fa-brain text-[10px]"></i>
          Episode Intelligence Matches
        </span>
        <div className="h-px flex-grow bg-indigo-100"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {episodes.map((ep, idx) => {
          const cardKey = `${ep.id || ep.title}-${idx}`;
          const style = getConfidenceStyle(ep.confidence);
          const vBadge = getVerificationBadge(ep);
          const linkedItem = ep.matchedCatalogId ? catalogMap.get(ep.matchedCatalogId) : undefined;
          const directLink = ep.telegramLink || linkedItem?.telegram_link;

          return (
            <div
              key={cardKey}
              className="bg-white rounded-2xl border border-indigo-100 shadow-sm hover:shadow-lg transition-all p-5 flex flex-col"
            >
              {/* Top provenance + confidence badges */}
              <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border flex items-center gap-1.5 ${vBadge.cls}`}
                >
                  <i className={`fa-solid ${vBadge.icon} text-[9px]`}></i>
                  {vBadge.label}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${style.badge}`}
                >
                  {ep.confidence}% • {style.label}
                </span>
              </div>

              {/* Episode Titles: English + Tamil + Hindi + Japanese */}
              <h4 className="text-base font-black text-slate-900 leading-snug mb-1.5">
                {ep.title}
              </h4>

              {(ep.taTitle || ep.hiTitle || ep.jpTitle) && (
                <div className="space-y-1 mb-3 text-[11px]">
                  {ep.taTitle && (
                    <div className="text-emerald-700 font-semibold flex items-start gap-1.5">
                      <span className="text-[9px] font-black uppercase bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded shrink-0">
                        TA
                      </span>
                      <span className="leading-snug">{ep.taTitle}</span>
                    </div>
                  )}
                  {ep.hiTitle && (
                    <div className="text-orange-700 font-semibold flex items-start gap-1.5">
                      <span className="text-[9px] font-black uppercase bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded shrink-0">
                        HI
                      </span>
                      <span className="leading-snug">{ep.hiTitle}</span>
                    </div>
                  )}
                  {ep.jpTitle && (
                    <div className="text-slate-500 font-medium flex items-start gap-1.5">
                      <span className="text-[9px] font-black uppercase bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded shrink-0">
                        JP
                      </span>
                      <span className="leading-snug">
                        {ep.jpTitle}
                        {ep.jpRomaji ? ` (${ep.jpRomaji})` : ''}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Season & Episode Reference Grid */}
              <div className="grid grid-cols-1 gap-2 mb-3 text-xs">
                {(ep.indiaSeason || ep.indiaEpisode) && (
                  <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl px-3 py-2 flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <i className="fa-solid fa-flag text-indigo-500 mt-0.5 text-[11px]"></i>
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-wider text-indigo-500">
                          India / Hungama &amp; Disney
                        </div>
                        <div className="font-bold text-slate-800">
                          {[ep.indiaSeason, ep.indiaEpisode].filter(Boolean).join(' • ')}
                        </div>
                      </div>
                    </div>
                    {ep.indiaMappingStatus && ep.indiaMappingStatus !== 'verified' && (
                      <span className="text-[9px] font-black uppercase text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded shrink-0">
                        {ep.indiaMappingStatus === 'year_mapped' ? 'Year Est. Only' : 'Unverified'}
                      </span>
                    )}
                  </div>
                )}

                {ep.japanRef && (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 flex items-start gap-2">
                    <i className="fa-solid fa-clapperboard text-slate-500 mt-0.5 text-[11px]"></i>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                        Original JP Ref
                      </div>
                      <div className="font-bold text-slate-700">{ep.japanRef}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Confidence bar */}
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                  style={{ width: `${Math.min(100, Math.max(0, ep.confidence))}%` }}
                />
              </div>

              {/* Summary */}
              {ep.summary && (
                <p className="text-xs text-slate-600 leading-relaxed mb-3 line-clamp-3">
                  {ep.summary}
                </p>
              )}

              {/* Gadgets */}
              {ep.gadgets && ep.gadgets.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {ep.gadgets.map((g, gi) => (
                    <span
                      key={gi}
                      className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md"
                    >
                      🔧 {g}
                    </span>
                  ))}
                </div>
              )}

              {/* Cross-References (1979 <-> 2005 remakes / Movies) */}
              {ep.crossRefs && ep.crossRefs.length > 0 && (
                <div className="mb-3">
                  <div className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">
                    Cross-References
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {ep.crossRefs.slice(0, 2).map((ref, ri) => (
                      <span
                        key={ri}
                        className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md"
                      >
                        ↔ {ref.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Honest caveat note */}
              {ep.note && (
                <p className="text-[11px] text-slate-500 italic bg-slate-50 rounded-lg px-2.5 py-1.5 mb-4">
                  Note: {ep.note}
                </p>
              )}

              {/* Telegram / Season Pack CTA */}
              <div className="mt-auto space-y-2.5 pt-2">
                {directLink && (
                  <div className="flex gap-2">
                    <a
                      href={directLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-grow flex items-center justify-center gap-2 bg-[#229ED9] hover:bg-[#1e88ba] text-white py-2 px-3 rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      <i className="fa-brands fa-telegram"></i>
                      {ep.telegramLink
                        ? 'Open Episode'
                        : `Open ${linkedItem?.season || linkedItem?.type || 'Telegram'}`}
                    </a>
                    {linkedItem && onOpenCatalogItem && (
                      <button
                        type="button"
                        onClick={() => onOpenCatalogItem(linkedItem)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 text-xs font-bold transition-colors bg-slate-50"
                      >
                        Details
                      </button>
                    )}
                  </div>
                )}

                {/* Feedback & Correction Workflow */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleHelpful(ep, cardKey)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-colors ${
                      helpfulSent[cardKey]
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                    }`}
                  >
                    <i className="fa-solid fa-thumbs-up"></i>
                    {helpfulSent[cardKey] ? 'Marked Helpful' : 'Helpful?'}
                  </button>
                  {onSuggestCorrection && (
                    <button
                      type="button"
                      onClick={() => onSuggestCorrection(ep)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                    >
                      <i className="fa-solid fa-pen-to-square"></i>
                      Correct Season / Ep
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
