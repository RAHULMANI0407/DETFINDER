import React, { useState } from "react";
import { ContentItem, ContentType, Language } from "../types";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";

interface AdminDashboardProps {
  onClose: () => void;
  onAddItem?: (item: ContentItem) => void;
}

const inputClass =
  "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors";

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onClose, onAddItem }) => {
  const [formData, setFormData] = useState<Partial<ContentItem>>({
    type: ContentType.MOVIE,
    language: Language.TAMIL,
    imdbRating: "",
  });
  const [keywordInput, setKeywordInput] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const keywords = keywordInput
        .split(",")
        .map(k => k.trim())
        .filter(Boolean);

      const itemPayload = {
        title: formData.title?.trim() || "",
        type: formData.type || ContentType.MOVIE,
        language: formData.language || Language.TAMIL,
        telegram_link: formData.telegram_link?.trim() || "",
        image: formData.image?.trim() || "",
        imdbRating: formData.imdbRating?.trim() || "",
        description: formData.description?.trim() || "",
        keywords,
      };

      const docRef = await addDoc(collection(db, "content_items"), {
        ...itemPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      onAddItem?.({
        id: docRef.id,
        ...itemPayload,
      });

      alert("✅ Content added successfully");
      onClose();
    } catch (err) {
      alert("❌ Failed to add content. Check Firestore rules or console for details.");
      console.error("AdminDashboard addDoc error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl">
        <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black uppercase">Admin Terminal</h2>
            <p className="text-slate-400 text-[10px] uppercase">Database Control</p>
          </div>
          <button onClick={onClose}>
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* TITLE */}
          <input
            required
            placeholder="Title"
            className={`md:col-span-2 ${inputClass}`}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
          />

          {/* TYPE */}
          <select
            value={formData.type}
            className={inputClass}
            onChange={e =>
              setFormData({ ...formData, type: e.target.value as ContentType })
            }
          >
            {Object.values(ContentType).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          {/* LANGUAGE */}
          <select
            value={formData.language}
            className={inputClass}
            onChange={e =>
              setFormData({ ...formData, language: e.target.value as Language })
            }
          >
            {Object.values(Language).map(l => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>

          {/* TELEGRAM */}
          <input
            required
            placeholder="Telegram Link"
            className={inputClass}
            onChange={e =>
              setFormData({ ...formData, telegram_link: e.target.value })
            }
          />

          {/* IMAGE */}
          <input
            placeholder="Image URL"
            className={inputClass}
            onChange={e =>
              setFormData({ ...formData, image: e.target.value })
            }
          />

          {/* KEYWORDS */}
          <input
            required
            placeholder="Keywords (comma separated)"
            className={inputClass}
            value={keywordInput}
            onChange={e => setKeywordInput(e.target.value)}
          />

          {/* IMDB */}
          <input
            placeholder="IMDB Rating"
            className={inputClass}
            onChange={e =>
              setFormData({ ...formData, imdbRating: e.target.value })
            }
          />

          {/* DESCRIPTION */}
          <textarea
            required
            rows={3}
            placeholder="Description"
            className={`md:col-span-2 ${inputClass} resize-none`}
            onChange={e =>
              setFormData({ ...formData, description: e.target.value })
            }
          />

          {/* SUBMIT */}
          <button
            disabled={loading}
            className="md:col-span-2 bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-black"
          >
            {loading ? "Saving..." : "Push to Database"}
          </button>
        </form>
      </div>
    </div>
  );
};
