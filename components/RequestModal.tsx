import React, { useState, useEffect } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface RequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: 'request' | 'broken_link';
  initialTitle?: string;
  itemId?: string;
}

export const RequestModal: React.FC<RequestModalProps> = ({
  isOpen,
  onClose,
  initialType = 'request',
  initialTitle = '',
  itemId,
}) => {
  const [type, setType] = useState<'request' | 'broken_link'>(initialType);
  const [title, setTitle] = useState(initialTitle);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setType(initialType);
      setTitle(initialTitle);
      setDetails('');
      setSubmitted(false);
      setError('');
    }
  }, [isOpen, initialType, initialTitle]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setError('');

    try {
      await addDoc(collection(db, 'user_requests'), {
        type,
        title: title.trim(),
        details: details.trim(),
        itemId: itemId || '',
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Failed to submit request:', err);
      setError('Could not submit right now. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md">
      <div className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="bg-blue-600 p-6 text-white flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight">
              {type === 'broken_link' ? 'Report Broken Link' : 'Request Content'}
            </h3>
            <p className="text-blue-100 text-[11px] font-medium">
              {type === 'broken_link'
                ? 'Let us know if a Telegram link is not working.'
                : 'Missing a Doraemon Tamil movie or episode?'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
              <i className="fa-solid fa-check"></i>
            </div>
            <h4 className="text-xl font-black text-slate-900 mb-2">Thank You!</h4>
            <p className="text-sm text-slate-500 mb-6">
              Your {type === 'broken_link' ? 'report' : 'request'} has been sent to the DET Finder team.
            </p>
            <button
              onClick={onClose}
              className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 text-xs font-bold p-3 rounded-xl">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setType('request')}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  type === 'request'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Request Movie/Ep
              </button>
              <button
                type="button"
                onClick={() => setType('broken_link')}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  type === 'broken_link'
                    ? 'bg-white text-red-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Broken Link
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                Movie / Episode Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Nobita's Little Star Wars 2021"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                Details (Optional)
              </label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={
                  type === 'broken_link'
                    ? 'Describe what happened when opening the link...'
                    : 'Season, scene, or Tamil dub details...'
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white py-3.5 rounded-xl font-black text-sm uppercase tracking-wider shadow-lg shadow-blue-200 transition-all"
            >
              {submitting ? 'Sending...' : 'Submit'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
