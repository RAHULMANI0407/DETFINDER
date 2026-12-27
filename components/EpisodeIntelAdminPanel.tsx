import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { verifyAdminAccess } from '../lib/adminAuth';
import { EpisodeFeedback, EpisodeOverride } from '../types';
import {
  ensureEpisodeDatabaseLoaded,
  getEpisodeIntelligenceStats,
} from '../lib/episodeIntelligence';
import {
  fetchSearchAnalyticsSummary,
  SearchAnalyticsSummary,
} from '../lib/searchAnalytics';
import { SearchService } from '../services/geminiService';

interface PendingTelegramPost {
  id: string;
  tgMsgId: string;
  channel: string;
  tgLink: string;
  rawText: string;
  detectedSeason: string;
  detectedEpisode: string;
  candidateEpisodeId: string;
  candidateTitle: string;
  candidateConfidence: number;
  status: 'pending' | 'approved' | 'dismissed';
}

interface EpisodeIntelAdminPanelProps {
  liveOverrides: Record<string, EpisodeOverride>;
  onOverridesUpdated: (next: Record<string, EpisodeOverride>) => void;
}

export const EpisodeIntelAdminPanel: React.FC<EpisodeIntelAdminPanelProps> = ({
  liveOverrides,
  onOverridesUpdated,
}) => {
  const [dbReady, setDbReady] = useState(false);
  const [feedback, setFeedback] = useState<EpisodeFeedback[]>([]);
  const [pendingPosts, setPendingPosts] = useState<PendingTelegramPost[]>([]);
  const [analytics, setAnalytics] = useState<SearchAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncText, setSyncText] = useState('');
  const [syncStatus, setSyncStatus] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [authError, setAuthError] = useState('');

  const stats = getEpisodeIntelligenceStats(liveOverrides);

  const assertAdmin = async (): Promise<boolean> => {
    const ok = await verifyAdminAccess(auth.currentUser);
    if (!ok) {
      setAuthError('Unauthorized: Only verified admin accounts can approve corrections or import mappings.');
      return false;
    }
    setAuthError('');
    return true;
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      await ensureEpisodeDatabaseLoaded();
      setDbReady(true);

      const fbSnap = await getDocs(collection(db, 'episode_feedback'));
      const fbList: EpisodeFeedback[] = fbSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          episodeId: data.episodeId || '',
          episodeTitle: data.episodeTitle || '',
          query: data.query || '',
          feedbackType: data.feedbackType || 'correction',
          suggestedIndiaSeason: data.suggestedIndiaSeason || '',
          suggestedIndiaEp: data.suggestedIndiaEp || '',
          suggestedTaTitle: data.suggestedTaTitle || '',
          suggestedHiTitle: data.suggestedHiTitle || '',
          suggestedTgLink: data.suggestedTgLink || '',
          note: data.note || '',
          status: data.status || 'pending',
          createdAt: data.createdAt,
        };
      });
      fbList.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      });
      setFeedback(fbList);

      try {
        const summary = await fetchSearchAnalyticsSummary(fbList);
        setAnalytics(summary);
      } catch (err) {
        console.warn('Analytics load skipped:', err);
      }

      try {
        const tgSnap = await getDocs(collection(db, 'telegram_pending_posts'));
        const tgList: PendingTelegramPost[] = tgSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            tgMsgId: data.tgMsgId || '',
            channel: data.channel || '',
            tgLink: data.tgLink || '',
            rawText: data.rawText || '',
            detectedSeason: data.detectedSeason || '',
            detectedEpisode: data.detectedEpisode || '',
            candidateEpisodeId: data.candidateEpisodeId || '',
            candidateTitle: data.candidateTitle || '',
            candidateConfidence: Number(data.candidateConfidence || 0),
            status: data.status || 'pending',
          };
        });
        setPendingPosts(tgList.filter((p) => p.status === 'pending'));
      } catch (err) {
        console.warn('Pending Telegram posts load skipped:', err);
      }
    } catch (err) {
      console.error('Failed to load episode intel:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleApproveFeedback = async (fb: EpisodeFeedback) => {
    if (!(await assertAdmin())) return;
    try {
      const targetId =
        fb.episodeId ||
        `comm-${fb.episodeTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}`;

      const existing = liveOverrides[targetId];
      const overrideData: EpisodeOverride = {
        id: targetId,
        en: existing?.en || fb.episodeTitle,
        ...(fb.suggestedIndiaSeason ? { indiaSeason: fb.suggestedIndiaSeason } : existing?.indiaSeason ? { indiaSeason: existing.indiaSeason } : {}),
        ...(fb.suggestedIndiaEp ? { indiaEp: fb.suggestedIndiaEp } : existing?.indiaEp ? { indiaEp: existing.indiaEp } : {}),
        indiaStatus: 'verified',
        ...(fb.suggestedTaTitle ? { ta: fb.suggestedTaTitle } : existing?.ta ? { ta: existing.ta } : {}),
        ...(fb.suggestedHiTitle ? { hi: fb.suggestedHiTitle } : existing?.hi ? { hi: existing.hi } : {}),
        ...(fb.suggestedTgLink ? { tgLink: fb.suggestedTgLink } : existing?.tgLink ? { tgLink: existing.tgLink } : {}),
        status: 'community_verified',
        note: fb.note || 'Approved from user feedback.',
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'episode_overrides', targetId), overrideData, { merge: true });
      await updateDoc(doc(db, 'episode_feedback', fb.id), { status: 'approved' });

      SearchService.clearMemoryCache();
      onOverridesUpdated({ ...liveOverrides, [targetId]: overrideData });
      setFeedback((prev) =>
        prev.map((item) => (item.id === fb.id ? { ...item, status: 'approved' } : item))
      );
    } catch (err) {
      console.error('Failed to approve feedback:', err);
      alert('Failed to approve correction (check admin permissions in Firestore rules).');
    }
  };

  const handleRejectFeedback = async (fb: EpisodeFeedback) => {
    if (!(await assertAdmin())) return;
    try {
      await updateDoc(doc(db, 'episode_feedback', fb.id), { status: 'rejected' });
      setFeedback((prev) =>
        prev.map((item) => (item.id === fb.id ? { ...item, status: 'rejected' } : item))
      );
    } catch (err) {
      console.error('Failed to reject feedback:', err);
    }
  };

  const handleApprovePendingPost = async (post: PendingTelegramPost) => {
    if (!(await assertAdmin())) return;
    if (!post.candidateEpisodeId) return;
    try {
      const ov: EpisodeOverride = {
        id: post.candidateEpisodeId,
        en: post.candidateTitle,
        ...(post.detectedSeason ? { indiaSeason: post.detectedSeason } : {}),
        ...(post.detectedEpisode ? { indiaEp: post.detectedEpisode } : {}),
        indiaStatus: post.detectedSeason && post.detectedEpisode ? 'verified' : 'year_mapped',
        tgLink: post.tgLink,
        tgMsgId: post.tgMsgId,
        status: 'verified',
        note: `Confirmed from Telegram @${post.channel} post #${post.tgMsgId}`,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'episode_overrides', ov.id), ov, { merge: true });
      await updateDoc(doc(db, 'telegram_pending_posts', post.id), { status: 'approved' });
      SearchService.clearMemoryCache();
      onOverridesUpdated({ ...liveOverrides, [ov.id]: ov });
      setPendingPosts((prev) => prev.filter((p) => p.id !== post.id));
    } catch (err) {
      console.error('Failed to approve pending post:', err);
    }
  };

  const handleDismissPendingPost = async (post: PendingTelegramPost) => {
    if (!(await assertAdmin())) return;
    try {
      await updateDoc(doc(db, 'telegram_pending_posts', post.id), { status: 'dismissed' });
      setPendingPosts((prev) => prev.filter((p) => p.id !== post.id));
    } catch (err) {
      console.error('Failed to dismiss post:', err);
    }
  };

  const handleTelegramSyncImport = async () => {
    if (!syncText.trim()) return;
    if (!(await assertAdmin())) return;
    setSyncing(true);
    setSyncStatus('');

    try {
      const parsed = JSON.parse(syncText);
      const entries = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.synced)
          ? parsed.synced
          : [];

      if (entries.length === 0) {
        setSyncStatus('No valid entries found in JSON (expected array or { synced: [...] }).');
        return;
      }

      const batch = writeBatch(db);
      const nextOverrides = { ...liveOverrides };
      let count = 0;

      for (const entry of entries) {
        if (!entry.id) continue;
        const ov: EpisodeOverride = {
          id: String(entry.id),
          ...(entry.title ? { en: String(entry.title) } : {}),
          ...(entry.indiaSeason ? { indiaSeason: String(entry.indiaSeason) } : {}),
          ...(entry.indiaEp ? { indiaEp: String(entry.indiaEp) } : {}),
          indiaStatus: entry.indiaStatus || 'verified',
          ...(entry.ta ? { ta: String(entry.ta) } : {}),
          ...(entry.hi ? { hi: String(entry.hi) } : {}),
          ...(entry.tgLink ? { tgLink: String(entry.tgLink) } : {}),
          ...(entry.tgMsgId ? { tgMsgId: String(entry.tgMsgId) } : {}),
          status: 'verified',
          updatedAt: serverTimestamp(),
        };
        batch.set(doc(db, 'episode_overrides', ov.id), ov, { merge: true });
        nextOverrides[ov.id] = ov;
        count++;
        if (count >= 450) break;
      }

      await batch.commit();
      SearchService.clearMemoryCache();
      onOverridesUpdated(nextOverrides);
      setSyncStatus(`Synced ${count} episode links & mappings live to Firestore.`);
      setSyncText('');
    } catch (err: any) {
      setSyncStatus(`Import failed: ${err.message || 'Invalid JSON / permission denied'}`);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {authError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold p-4 rounded-2xl">
          {authError}
        </div>
      )}

      {/* Live Intelligence Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: dbReady ? 'Total Segments' : 'Loading DB…', val: stats.total, cls: 'text-indigo-700' },
          { label: '1979 Series', val: stats.series1979, cls: 'text-blue-700' },
          { label: '2005 Series', val: stats.series2005, cls: 'text-sky-700' },
          { label: 'Cross-Referenced', val: stats.withCrossRefs, cls: 'text-purple-700' },
          { label: 'India Verified', val: stats.verifiedIndia, cls: 'text-emerald-700' },
          { label: 'Year Est. Only', val: stats.yearMapped, cls: 'text-amber-700' },
          { label: 'Tamil Titles', val: stats.withTamil, cls: 'text-green-700' },
          { label: 'Hindi Titles', val: stats.withHindi, cls: 'text-orange-700' },
          { label: 'With Gadgets', val: stats.withGadgets, cls: 'text-cyan-700' },
          { label: 'Telegram Linked', val: stats.withTelegram, cls: 'text-[#229ED9]' },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white border border-slate-200 rounded-2xl p-3.5 text-center shadow-sm"
          >
            <div className={`text-xl font-black ${s.cls}`}>{s.val}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Search Intelligence Analytics */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="font-black text-slate-900 text-sm uppercase">
              Search Intelligence Analytics
            </h3>
            <p className="text-xs text-slate-500">
              Tracks recent searches, unsuccessful queries, popular episodes, and flagged mismatches (last 500 events).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {analytics ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-slate-900">{analytics.totalSearches}</div>
                <div className="text-[10px] font-bold text-slate-400 uppercase">Searches Tracked</div>
              </div>
              <div className="bg-red-50/70 border border-red-100 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-red-600">{analytics.zeroResultCount}</div>
                <div className="text-[10px] font-bold text-red-400 uppercase">Unsuccessful</div>
              </div>
              <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-amber-700">{analytics.zeroResultRate}%</div>
                <div className="text-[10px] font-bold text-amber-500 uppercase">Zero-Result Rate</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div className="font-black text-slate-700 uppercase text-[10px] mb-2">Top Searches</div>
                {analytics.topQueries.length === 0 ? (
                  <p className="text-slate-400 italic">No search events recorded yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {analytics.topQueries.slice(0, 6).map((q) => (
                      <li key={q.label} className="flex justify-between">
                        <span className="truncate pr-2 text-slate-700">{q.label}</span>
                        <span className="font-black text-blue-600">{q.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-red-50/40 rounded-xl p-3 border border-red-100">
                <div className="font-black text-red-700 uppercase text-[10px] mb-2">Unsuccessful / Zero-Result Queries</div>
                {analytics.failedQueries.length === 0 ? (
                  <p className="text-slate-400 italic">No zero-result queries yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {analytics.failedQueries.slice(0, 6).map((q) => (
                      <li key={q.label} className="flex justify-between">
                        <span className="truncate pr-2 text-slate-700">{q.label}</span>
                        <span className="font-black text-red-600">{q.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-indigo-50/40 rounded-xl p-3 border border-indigo-100">
                <div className="font-black text-indigo-700 uppercase text-[10px] mb-2">Popular Matched Episodes</div>
                {analytics.popularEpisodes.length === 0 ? (
                  <p className="text-slate-400 italic">No episode matches logged yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {analytics.popularEpisodes.slice(0, 6).map((ep) => (
                      <li key={ep.title} className="flex justify-between">
                        <span className="truncate pr-2 text-slate-700">{ep.title}</span>
                        <span className="font-black text-indigo-700">{ep.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-amber-50/40 rounded-xl p-3 border border-amber-100">
                <div className="font-black text-amber-700 uppercase text-[10px] mb-2">Most Flagged / Incorrect Matches</div>
                {analytics.flaggedEpisodes.length === 0 ? (
                  <p className="text-slate-400 italic">No incorrect-match flags yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {analytics.flaggedEpisodes.slice(0, 6).map((ep) => (
                      <li key={ep.title} className="flex justify-between">
                        <span className="truncate pr-2 text-slate-700">{ep.title}</span>
                        <span className="font-black text-amber-700">
                          {ep.corrections} fix{ep.corrections === 1 ? '' : 'es'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-400 italic">Loading analytics…</p>
        )}
      </div>

      {/* Auto-Synced Pending Telegram Channel Posts */}
      {pendingPosts.length > 0 && (
        <div className="bg-white border border-blue-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="font-black text-slate-900 text-sm uppercase">
            Pending Auto-Synced Telegram Posts ({pendingPosts.length})
          </h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {pendingPosts.map((post) => (
              <div
                key={post.id}
                className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-bold text-slate-800">{post.rawText.slice(0, 120)}</div>
                  <div className="text-slate-500">
                    Detected: {[post.detectedSeason, post.detectedEpisode].filter(Boolean).join(' • ') || '—'}
                    {post.candidateTitle ? ` | Candidate: ${post.candidateTitle} (${post.candidateConfidence}%)` : ''}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {post.candidateEpisodeId && (
                    <button
                      type="button"
                      onClick={() => void handleApprovePendingPost(post)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                    >
                      Approve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDismissPendingPost(post)}
                    className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual Telegram Export Sync Importer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <div>
          <h3 className="font-black text-slate-900 text-sm uppercase">
            Telegram Catalogue Sync (Backfill / Export)
          </h3>
          <p className="text-xs text-slate-500">
            New posts sync automatically via <code className="bg-slate-100 px-1.5 py-0.5 rounded">/api/telegram-webhook</code>. For old channel history, run <code className="bg-slate-100 px-1.5 py-0.5 rounded">node scripts/sync-telegram.mjs result.json</code> and paste the output JSON below.
          </p>
        </div>
        <textarea
          rows={4}
          value={syncText}
          onChange={(e) => setSyncText(e.target.value)}
          placeholder='{"synced": [{"id": "2005-ep896", "indiaSeason": "Season 14", "indiaEp": "Episode 1", "tgLink": "https://t.me/Doraemonevrtamilepisode/36"}]}'
          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 focus:outline-none focus:border-blue-500"
        />
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            disabled={syncing || !syncText.trim()}
            onClick={() => void handleTelegramSyncImport()}
            className="bg-[#229ED9] hover:bg-[#1e88ba] disabled:bg-slate-300 text-white px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2"
          >
            <i className="fa-brands fa-telegram"></i>
            {syncing ? 'Syncing...' : 'Sync to Episode DB'}
          </button>
          {syncStatus && <span className="text-xs font-bold text-slate-700">{syncStatus}</span>}
        </div>
      </div>

      {/* Feedback & Correction Workflow Queue */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="font-black text-slate-900 text-sm uppercase">
          Search Feedback &amp; Corrections Queue
        </h3>

        {feedback.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No episode feedback submitted yet.</p>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {feedback.map((fb) => (
              <div
                key={fb.id}
                className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                        fb.feedbackType === 'helpful'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {fb.feedbackType}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                        fb.status === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : fb.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {fb.status}
                    </span>
                    <span className="font-black text-slate-900">{fb.episodeTitle}</span>
                  </div>
                  {fb.query && <div className="text-slate-500">Query: “{fb.query}”</div>}
                  {(fb.suggestedIndiaSeason || fb.suggestedIndiaEp || fb.suggestedTaTitle || fb.suggestedHiTitle || fb.suggestedTgLink) && (
                    <div className="text-slate-700 font-medium">
                      {[
                        fb.suggestedIndiaSeason,
                        fb.suggestedIndiaEp,
                        fb.suggestedTaTitle ? `TA: ${fb.suggestedTaTitle}` : '',
                        fb.suggestedHiTitle ? `HI: ${fb.suggestedHiTitle}` : '',
                        fb.suggestedTgLink ? `TG: ${fb.suggestedTgLink}` : '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </div>
                  )}
                  {fb.note && <div className="italic text-slate-500">{fb.note}</div>}
                </div>

                {fb.status === 'pending' && fb.feedbackType !== 'helpful' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleApproveFeedback(fb)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                    >
                      Approve &amp; Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRejectFeedback(fb)}
                      className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-bold"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
