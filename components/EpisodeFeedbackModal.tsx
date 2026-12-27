import React, { useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { EpisodeMatch } from '../types';

interface EpisodeFeedbackModalProps {
  episode: EpisodeMatch | null;
  query: string;
  onClose: () => void;
}

export const EpisodeFeedbackModal: React.FC<EpisodeFeedbackModalProps> = ({
  episode,
  query,
  onClose,
}) => {
  const [suggestedIndiaSeason, setSuggestedIndiaSeason] = useState('');
  const [suggestedIndiaEp, setSuggestedIndiaEp] = useState('');
  const [suggestedTaTitle, setSuggestedTaTitle] = useState('');
  const [suggestedHiTitle, setSuggestedHiTitle] = useState('');
  const [suggestedTgLink, setSuggestedTgLink] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (episode) {
      setSuggestedIndiaSeason(episode.indiaSeason || '');
      setSuggestedIndiaEp(episode.indiaEpisode || '');
      setSuggestedTaTitle(episode.taTitle || '');
      setSuggestedHiTitle(episode.hiTitle || '');
      setSuggestedTgLink(episode.telegramLink || '');
      setNote('');
      setSubmitted(false);
      setError('');
    }
  }, [episode]);

  if (!episode) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await addDoc(collection(db, 'episode_feedback'), {
        episodeId: episode.id || '',
        episodeTitle: episode.title,
        query: query || '',
        feedbackType: 'correction',
        suggestedIndiaSeason: suggestedIndiaSeason.trim(),
        suggestedIndiaEp: suggestedIndiaEp.trim(),
        suggestedTaTitle: suggestedTaTitle.trim(),
        suggestedHiTitle: suggestedHiTitle.trim(),
        suggestedTgLink: suggestedTgLink.trim(),
        note: note.trim(),
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Failed to submit episode feedback:', err);
      setError('Could not save your correction right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-md">
      <div className="bg-white w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        <div className="bg-indigo-600 p-5 text-white flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base font-black uppercase tracking-tight">
              Suggest Episode Correction
            </h3>
            <p className="text-indigo-100 text-[11px] font-medium truncate max-w-[300px]">
              {episode.title}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
              <i className="fa-solid fa-check"></i>
            </div>
            <h4 className="text-xl font-black text-slate-900 mb-2">Correction Sent!</h4>
            <p className="text-sm text-slate-500 mb-6">
              Our team will review it in the Admin Dashboard and promote verified mappings live.
            </p>
            <button
              onClick={onClose}
              className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold text-sm hover:bg-slate-800"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 text-xs font-bold p-3 rounded-xl">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  India Season
                </label>
                <input
                  type="text"
                  value={suggestedIndiaSeason}
                  onChange={(e) => setSuggestedIndiaSeason(e.target.value)}
                  placeholder="e.g. Season 18"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  India Episode
                </label>
                <input
                  type="text"
                  value={suggestedIndiaEp}
                  onChange={(e) => setSuggestedIndiaEp(e.target.value)}
                  placeholder="e.g. Episode 1"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Tamil Title (Optional)
              </label>
              <input
                type="text"
                value={suggestedTaTitle}
                onChange={(e) => setSuggestedTaTitle(e.target.value)}
                placeholder="தமிழ் / Tanglish title"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Hindi Title (Optional)
              </label>
              <input
                type="text"
                value={suggestedHiTitle}
                onChange={(e) => setSuggestedHiTitle(e.target.value)}
                placeholder="हिन्दी / Hinglish title"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Telegram Post Link (Optional)
              </label>
              <input
                type="url"
                value={suggestedTgLink}
                onChange={(e) => setSuggestedTgLink(e.target.value)}
                placeholder="https://t.me/Doraemonevrtamilepisode/..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                Note / Why is this wrong?
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. On Hungama Tamil this aired as Season 15 Episode 12..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white py-3.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-200"
            >
              {submitting ? 'Submitting...' : 'Submit Correction'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
