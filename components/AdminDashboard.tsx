import React, { useState, useEffect, useMemo } from "react";
import {
  AnnouncementConfig,
  AnnouncementPlacement,
  AnnouncementTiming,
  ContentItem,
  ContentType,
  EpisodeOverride,
  Language,
  SiteSettings,
  UserRequest,
} from "../types";
import { EpisodeIntelAdminPanel } from "./EpisodeIntelAdminPanel";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { SearchService } from "../services/geminiService";
import { dataset as staticDataset } from "../data/dataset";

interface AdminDashboardProps {
  onClose: () => void;
  firestoreItems: ContentItem[];
  onAddItem: (item: ContentItem) => void;
  onUpdateItem: (item: ContentItem) => void;
  onDeleteItem: (id: string) => void;
  onBulkAddItems: (items: ContentItem[]) => void;
  siteSettings: SiteSettings;
  onUpdateSettings: (settings: SiteSettings) => void;
  episodeOverrides?: Record<string, EpisodeOverride>;
  onUpdateEpisodeOverrides?: (overrides: Record<string, EpisodeOverride>) => void;
}

type AdminTab = "content" | "episodes" | "bulk" | "insights" | "requests" | "announcement" | "settings";

const defaultAnnouncement = (): AnnouncementConfig => ({
  enabled: false,
  title: "",
  message: "",
  buttonText: "Check Now",
  link: "",
  placement: "popup",
  timing: "after_instagram",
  updatedAt: "",
});

interface CachedQueryStat {
  query: string;
  count: number;
  zeroResults: boolean;
}

const inputClass =
  "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors";

const emptyForm = (): Partial<ContentItem> => ({
  title: "",
  type: ContentType.MOVIE,
  language: Language.TAMIL,
  season: "",
  telegram_link: "",
  image: "",
  imdbRating: "",
  description: "",
});

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onClose,
  firestoreItems,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onBulkAddItems,
  siteSettings,
  onUpdateSettings,
  episodeOverrides = {},
  onUpdateEpisodeOverrides,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>("content");

  // Content Manager state
  const [searchFilter, setSearchFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<ContentType | "All">("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<ContentItem>>(emptyForm);
  const [keywordInput, setKeywordInput] = useState("");
  const [savingItem, setSavingItem] = useState(false);

  // Bulk Import state
  const [bulkText, setBulkText] = useState("");
  const [bulkFormat, setBulkFormat] = useState<"json" | "csv">("json");
  const [bulkStatus, setBulkStatus] = useState("");
  const [importing, setImporting] = useState(false);

  // Search Insights & Cache state
  const [cacheDocsCount, setCacheDocsCount] = useState(0);
  const [topQueries, setTopQueries] = useState<CachedQueryStat[]>([]);
  const [zeroQueries, setZeroQueries] = useState<CachedQueryStat[]>([]);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);

  // User Requests state
  const [requests, setRequests] = useState<UserRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Site Settings state
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(siteSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Announcement state
  const [announcementForm, setAnnouncementForm] = useState<AnnouncementConfig>(
    siteSettings.announcement || defaultAnnouncement()
  );
  const [pushingAnnouncement, setPushingAnnouncement] = useState(false);

  useEffect(() => {
    setSettingsForm(siteSettings);
    if (siteSettings.announcement) {
      setAnnouncementForm(siteSettings.announcement);
    }
  }, [siteSettings]);

  const filteredItems = useMemo(() => {
    const q = searchFilter.toLowerCase().trim();
    return firestoreItems.filter((item) => {
      const matchesType = typeFilter === "All" || item.type === typeFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    });
  }, [firestoreItems, searchFilter, typeFilter]);

  const loadInsights = async () => {
    setLoadingInsights(true);
    try {
      const snap = await getDocs(collection(db, "search_cache"));
      setCacheDocsCount(snap.size);

      const statMap = new Map<string, CachedQueryStat>();
      snap.forEach((d) => {
        const data = d.data();
        const rawQuery = (data.query || d.id || "").toString().trim();
        if (!rawQuery) return;
        const key = rawQuery.toLowerCase();
        const matches = data.result?.matches;
        const isZero = Array.isArray(matches) && matches.length === 0;

        const existing = statMap.get(key);
        if (existing) {
          existing.count += 1;
          existing.zeroResults = existing.zeroResults && isZero;
        } else {
          statMap.set(key, { query: rawQuery, count: 1, zeroResults: isZero });
        }
      });

      const allStats = Array.from(statMap.values()).sort((a, b) => b.count - a.count);
      setTopQueries(allStats.slice(0, 20));
      setZeroQueries(allStats.filter((s) => s.zeroResults).slice(0, 20));
    } catch (err) {
      console.error("Failed to load search insights:", err);
    } finally {
      setLoadingInsights(false);
    }
  };

  const loadRequests = async () => {
    setLoadingRequests(true);
    try {
      const snap = await getDocs(collection(db, "user_requests"));
      const list: UserRequest[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          type: data.type === "broken_link" ? "broken_link" : "request",
          title: data.title || "",
          details: data.details || "",
          itemId: data.itemId || "",
          status: data.status === "resolved" ? "resolved" : "pending",
          createdAt: data.createdAt,
        };
      });
      list.sort((a, b) => {
        if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
        const tA = a.createdAt?.seconds || 0;
        const tB = b.createdAt?.seconds || 0;
        return tB - tA;
      });
      setRequests(list);
    } catch (err) {
      console.error("Failed to load user requests:", err);
    } finally {
      setLoadingRequests(false);
    }
  };

  useEffect(() => {
    if (activeTab === "insights") loadInsights();
    if (activeTab === "requests") loadRequests();
  }, [activeTab]);

  // Content CRUD handlers
  const openAddForm = (prefillTitle = "") => {
    setEditingId(null);
    setFormData({ ...emptyForm(), title: prefillTitle });
    setKeywordInput("");
    setShowForm(true);
    setActiveTab("content");
  };

  const openEditForm = (item: ContentItem) => {
    setEditingId(item.id);
    setFormData({ ...item });
    setKeywordInput((item.keywords || []).join(", "));
    setShowForm(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingItem(true);

    try {
      const keywords = keywordInput
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);

      const payload = {
        title: formData.title?.trim() || "",
        type: formData.type || ContentType.MOVIE,
        language: formData.language || Language.TAMIL,
        season: formData.season?.trim() || "",
        telegram_link: formData.telegram_link?.trim() || "",
        image: formData.image?.trim() || "",
        imdbRating: formData.imdbRating?.trim() || "",
        description: formData.description?.trim() || "",
        keywords,
      };

      if (editingId) {
        await updateDoc(doc(db, "content_items", editingId), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        onUpdateItem({ id: editingId, ...payload });
        alert("✅ Content updated successfully");
      } else {
        const docRef = await addDoc(collection(db, "content_items"), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onAddItem({ id: docRef.id, ...payload });
        alert("✅ Content added successfully");
      }
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      console.error("Failed to save content:", err);
      alert("❌ Failed to save content. Check Firestore rules or console.");
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: ContentItem) => {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;
    try {
      await deleteDoc(doc(db, "content_items", item.id));
      onDeleteItem(item.id);
    } catch (err) {
      console.error("Delete error:", err);
      alert("❌ Failed to delete item.");
    }
  };

  // Bulk Import handler
  const handleBulkImport = async () => {
    if (!bulkText.trim()) return;
    setImporting(true);
    setBulkStatus("");

    try {
      let parsedRows: Partial<ContentItem>[] = [];

      if (bulkFormat === "json") {
        const data = JSON.parse(bulkText);
        if (!Array.isArray(data)) throw new Error("JSON must be an array of objects.");
        parsedRows = data;
      } else {
        const lines = bulkText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        const startIdx = lines[0]?.toLowerCase().startsWith("title,") ? 1 : 0;
        for (let i = startIdx; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          if (!cols[0]) continue;
          parsedRows.push({
            title: cols[0],
            type: (cols[1] as ContentType) || ContentType.MOVIE,
            language: (cols[2] as Language) || Language.TAMIL,
            telegram_link: cols[3] || "",
            keywords: (cols[4] || "")
              .split("|")
              .map((k) => k.trim())
              .filter(Boolean),
            description: cols[5] || "",
            image: cols[6] || "",
            imdbRating: cols[7] || "",
          });
        }
      }

      if (parsedRows.length === 0) {
        setBulkStatus("No valid rows found to import.");
        setImporting(false);
        return;
      }

      const createdItems: ContentItem[] = [];
      for (let i = 0; i < parsedRows.length; i += 450) {
        const batch = writeBatch(db);
        const chunk = parsedRows.slice(i, i + 450);
        for (const row of chunk) {
          const ref = doc(collection(db, "content_items"));
          const itemPayload = {
            title: String(row.title || "").trim(),
            type: Object.values(ContentType).includes(row.type as ContentType)
              ? (row.type as ContentType)
              : ContentType.MOVIE,
            language: Object.values(Language).includes(row.language as Language)
              ? (row.language as Language)
              : Language.TAMIL,
            season: String(row.season || "").trim(),
            telegram_link: String(row.telegram_link || "").trim(),
            image: String(row.image || "").trim(),
            imdbRating: String(row.imdbRating || "").trim(),
            description: String(row.description || "").trim(),
            keywords: Array.isArray(row.keywords)
              ? row.keywords.map((k) => String(k).trim()).filter(Boolean)
              : String(row.keywords || "")
                  .split(",")
                  .map((k) => k.trim())
                  .filter(Boolean),
          };
          if (!itemPayload.title) continue;
          batch.set(ref, {
            ...itemPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          createdItems.push({ id: ref.id, ...itemPayload });
        }
        await batch.commit();
      }

      onBulkAddItems(createdItems);
      setBulkStatus(`✅ Successfully imported ${createdItems.length} items!`);
      setBulkText("");
    } catch (err: any) {
      console.error("Bulk import error:", err);
      setBulkStatus(`❌ Import failed: ${err?.message || "Invalid format"}`);
    } finally {
      setImporting(false);
    }
  };

  // Clear Search Cache handler
  const handleClearCache = async () => {
    if (!window.confirm("Clear all cached search results in Firestore & memory?")) return;
    setClearingCache(true);
    try {
      const snap = await getDocs(collection(db, "search_cache"));
      const docs = snap.docs;
      for (let i = 0; i < docs.length; i += 450) {
        const batch = writeBatch(db);
        docs.slice(i, i + 450).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
      SearchService.clearMemoryCache();
      setCacheDocsCount(0);
      setTopQueries([]);
      setZeroQueries([]);
      alert("✅ Search cache cleared!");
    } catch (err) {
      console.error("Failed to clear cache:", err);
      alert("❌ Failed to clear search cache.");
    } finally {
      setClearingCache(false);
    }
  };

  // Request actions
  const handleToggleRequestStatus = async (req: UserRequest) => {
    const nextStatus = req.status === "pending" ? "resolved" : "pending";
    try {
      await updateDoc(doc(db, "user_requests", req.id), { status: nextStatus });
      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: nextStatus } : r))
      );
    } catch (err) {
      console.error("Failed to update request:", err);
    }
  };

  const handleDeleteRequest = async (id: string) => {
    try {
      await deleteDoc(doc(db, "user_requests", id));
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error("Failed to delete request:", err);
    }
  };

  // Save Site Settings handler
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await setDoc(doc(db, "site_settings", "main"), settingsForm, { merge: true });
      onUpdateSettings(settingsForm);
      alert("✅ Site & AdSense settings saved!");
    } catch (err) {
      console.error("Failed to save settings:", err);
      alert("❌ Failed to save settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  // Push Announcement handler (always enables and pushes live)
  const handlePushAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementForm.message.trim()) {
      alert("Please enter an announcement message.");
      return;
    }
    setPushingAnnouncement(true);
    try {
      const nextAnnouncement: AnnouncementConfig = {
        ...announcementForm,
        enabled: true,
        title: announcementForm.title.trim(),
        message: announcementForm.message.trim(),
        buttonText: announcementForm.buttonText.trim() || "Check Now",
        link: announcementForm.link.trim(),
        updatedAt: new Date().toISOString(),
      };
      const updatedSettings: SiteSettings = {
        ...settingsForm,
        announcement: nextAnnouncement,
      };
      await setDoc(doc(db, "site_settings", "main"), updatedSettings, { merge: true });
      setSettingsForm(updatedSettings);
      setAnnouncementForm(nextAnnouncement);
      onUpdateSettings(updatedSettings);
      alert("✅ Announcement pushed live!");
    } catch (err) {
      console.error("Failed to push announcement:", err);
      alert("❌ Failed to push announcement.");
    } finally {
      setPushingAnnouncement(false);
    }
  };

  const handleDisableAnnouncement = async () => {
    setPushingAnnouncement(true);
    try {
      const nextAnnouncement: AnnouncementConfig = {
        ...announcementForm,
        enabled: false,
        updatedAt: new Date().toISOString(),
      };
      const updatedSettings: SiteSettings = {
        ...settingsForm,
        announcement: nextAnnouncement,
      };
      await setDoc(doc(db, "site_settings", "main"), updatedSettings, { merge: true });
      setSettingsForm(updatedSettings);
      setAnnouncementForm(nextAnnouncement);
      onUpdateSettings(updatedSettings);
      alert("✅ Announcement turned off.");
    } catch (err) {
      console.error("Failed to disable announcement:", err);
      alert("❌ Failed to turn off announcement.");
    } finally {
      setPushingAnnouncement(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: string }[] = [
    { id: "content", label: "Content", icon: "fa-film" },
    { id: "episodes", label: "Episode Intel", icon: "fa-brain" },
    { id: "bulk", label: "Bulk Import", icon: "fa-file-import" },
    { id: "insights", label: "Search & Cache", icon: "fa-chart-line" },
    { id: "requests", label: "Requests", icon: "fa-inbox" },
    { id: "announcement", label: "Announcements", icon: "fa-bullhorn" },
    { id: "settings", label: "AdSense & Site", icon: "fa-sliders" },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-md">
      <div className="bg-white w-full max-w-5xl rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-slate-900 px-6 py-5 text-white flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight">
              DET Admin Dashboard
            </h2>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              {firestoreItems.length} Live Firestore Items • {staticDataset.length} Static Items
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-slate-100 px-4 sm:px-6 py-2.5 flex gap-2 overflow-x-auto border-b border-slate-200 shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-white"
              }`}
            >
              <i className={`fa-solid ${tab.icon}`}></i>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-grow bg-slate-50/50">
          {/* TAB: EPISODE INTELLIGENCE & TELEGRAM SYNC */}
          {activeTab === "episodes" && (
            <EpisodeIntelAdminPanel
              liveOverrides={episodeOverrides}
              onOverridesUpdated={(next) => onUpdateEpisodeOverrides?.(next)}
            />
          )}

          {/* TAB 1: CONTENT MANAGER */}
          {activeTab === "content" && (
            <div className="space-y-4">
              {showForm ? (
                <form
                  onSubmit={handleSaveItem}
                  className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  <div className="md:col-span-2 flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-black text-slate-900 uppercase text-sm">
                      {editingId ? "Edit Content Item" : "Add New Content Item"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="text-xs font-bold text-slate-400 hover:text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>

                  <input
                    required
                    placeholder="Title"
                    value={formData.title || ""}
                    className={`md:col-span-2 ${inputClass}`}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />

                  <select
                    value={formData.type}
                    className={inputClass}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value as ContentType })
                    }
                  >
                    {Object.values(ContentType).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  <select
                    value={formData.language}
                    className={inputClass}
                    onChange={(e) =>
                      setFormData({ ...formData, language: e.target.value as Language })
                    }
                  >
                    {Object.values(Language).map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>

                  <input
                    required
                    placeholder="Telegram Link"
                    value={formData.telegram_link || ""}
                    className={inputClass}
                    onChange={(e) =>
                      setFormData({ ...formData, telegram_link: e.target.value })
                    }
                  />

                  <input
                    placeholder="Image URL (16:9 recommended)"
                    value={formData.image || ""}
                    className={inputClass}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  />

                  <input
                    required
                    placeholder="Keywords (comma separated)"
                    value={keywordInput}
                    className={inputClass}
                    onChange={(e) => setKeywordInput(e.target.value)}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <input
                      placeholder="Season (e.g. Season 14)"
                      value={formData.season || ""}
                      className={inputClass}
                      onChange={(e) => setFormData({ ...formData, season: e.target.value })}
                    />
                    <input
                      placeholder="IMDB Rating"
                      value={formData.imdbRating || ""}
                      className={inputClass}
                      onChange={(e) =>
                        setFormData({ ...formData, imdbRating: e.target.value })
                      }
                    />
                  </div>

                  <textarea
                    required
                    rows={3}
                    placeholder="Description"
                    value={formData.description || ""}
                    className={`md:col-span-2 ${inputClass} resize-none`}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                  />

                  <button
                    disabled={savingItem}
                    className="md:col-span-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white py-3.5 rounded-xl font-black text-sm uppercase tracking-wider"
                  >
                    {savingItem
                      ? "Saving..."
                      : editingId
                      ? "Save Changes"
                      : "Push to Database"}
                  </button>
                </form>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                    <div className="flex flex-grow gap-2">
                      <input
                        type="text"
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        placeholder="Filter Firestore items..."
                        className={inputClass}
                      />
                      <select
                        value={typeFilter}
                        onChange={(e) =>
                          setTypeFilter(e.target.value as ContentType | "All")
                        }
                        className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
                      >
                        <option value="All">All Types</option>
                        {Object.values(ContentType).map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={() => openAddForm()}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shrink-0 flex items-center justify-center gap-2 shadow-sm"
                    >
                      <i className="fa-solid fa-plus"></i> Add Content
                    </button>
                  </div>

                  {filteredItems.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center text-slate-400 text-sm">
                      No Firestore items match your filter. Click <strong>Add Content</strong> to create one.
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                      <div className="divide-y divide-slate-100">
                        {filteredItems.map((item) => (
                          <div
                            key={item.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] font-black uppercase">
                                  {item.type}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-green-50 text-green-700 text-[10px] font-bold">
                                  {item.language}
                                </span>
                                <h4 className="font-bold text-slate-900 text-sm truncate">
                                  {item.title}
                                </h4>
                              </div>
                              <p className="text-xs text-slate-500 truncate">
                                {item.telegram_link}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => openEditForm(item)}
                                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 text-xs font-bold transition-colors"
                              >
                                <i className="fa-solid fa-pen mr-1"></i> Edit
                              </button>
                              <button
                                onClick={() => handleDeleteItem(item)}
                                className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors"
                              >
                                <i className="fa-solid fa-trash mr-1"></i> Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 2: BULK IMPORT */}
          {activeTab === "bulk" && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-black text-slate-900 text-sm uppercase">
                    Bulk Import Movies & Episodes
                  </h3>
                  <p className="text-xs text-slate-500">
                    Paste a JSON array or CSV rows to batch-write into Firestore.
                  </p>
                </div>
                <div className="flex gap-1 bg-slate-100 p-1 rounded-xl self-start">
                  <button
                    onClick={() => setBulkFormat("json")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      bulkFormat === "json" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500"
                    }`}
                  >
                    JSON
                  </button>
                  <button
                    onClick={() => setBulkFormat("csv")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      bulkFormat === "csv" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500"
                    }`}
                  >
                    CSV
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600 font-mono overflow-x-auto">
                {bulkFormat === "json"
                  ? `[{"title":"Movie Title","type":"Movie","language":"Tamil","telegram_link":"https://t.me/...","keywords":["space","adventure"],"description":"Story...","image":"https://...","imdbRating":"7.5"}]`
                  : `title,type,language,telegram_link,keywords (pipe | separated),description,image,imdbRating`}
              </div>

              <textarea
                rows={8}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={
                  bulkFormat === "json" ? "Paste JSON array here..." : "Paste CSV lines here..."
                }
                className={`${inputClass} font-mono text-xs`}
              />

              {bulkStatus && (
                <div className="text-xs font-bold p-3 rounded-xl bg-blue-50 text-blue-800 border border-blue-100">
                  {bulkStatus}
                </div>
              )}

              <button
                onClick={handleBulkImport}
                disabled={importing || !bulkText.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider"
              >
                {importing ? "Importing..." : "Import to Firestore"}
              </button>
            </div>
          )}

          {/* TAB 3: SEARCH INSIGHTS & CACHE */}
          {activeTab === "insights" && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex gap-6">
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      Cached Entries
                    </div>
                    <div className="text-2xl font-black text-slate-900">{cacheDocsCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      Zero-Result Queries
                    </div>
                    <div className="text-2xl font-black text-amber-600">{zeroQueries.length}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={loadInsights}
                    disabled={loadingInsights}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    <i className="fa-solid fa-rotate mr-1"></i> Refresh
                  </button>
                  <button
                    onClick={handleClearCache}
                    disabled={clearingCache}
                    className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white text-xs font-bold"
                  >
                    {clearingCache ? "Clearing..." : "Clear Search Cache"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider mb-3">
                    Top Searched Queries
                  </h4>
                  {loadingInsights ? (
                    <p className="text-xs text-slate-400">Loading...</p>
                  ) : topQueries.length === 0 ? (
                    <p className="text-xs text-slate-400">No search cache data yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {topQueries.map((q, i) => (
                        <li
                          key={i}
                          className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg"
                        >
                          <span className="font-semibold text-slate-700 truncate">{q.query}</span>
                          <span className="font-black text-blue-600 ml-2">{q.count}x</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider mb-3">
                    Missing Content (Zero Results)
                  </h4>
                  {loadingInsights ? (
                    <p className="text-xs text-slate-400">Loading...</p>
                  ) : zeroQueries.length === 0 ? (
                    <p className="text-xs text-slate-400">No zero-result queries recorded.</p>
                  ) : (
                    <ul className="space-y-2">
                      {zeroQueries.map((q, i) => (
                        <li
                          key={i}
                          className="flex items-center justify-between text-xs bg-amber-50 px-3 py-2 rounded-lg"
                        >
                          <span className="font-semibold text-amber-900 truncate">{q.query}</span>
                          <button
                            onClick={() => openAddForm(q.query)}
                            className="text-[11px] font-black text-blue-600 hover:underline ml-2 shrink-0"
                          >
                            + Add
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: USER REQUESTS */}
          {activeTab === "requests" && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-slate-900 text-sm uppercase">
                  User Requests & Broken Link Reports
                </h3>
                <button
                  onClick={loadRequests}
                  disabled={loadingRequests}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  <i className="fa-solid fa-rotate mr-1"></i> Refresh
                </button>
              </div>

              {loadingRequests ? (
                <div className="bg-white p-8 rounded-2xl text-center text-xs text-slate-400">
                  Loading requests...
                </div>
              ) : requests.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                  No user requests or broken link reports yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {requests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              req.type === "broken_link"
                                ? "bg-red-100 text-red-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {req.type === "broken_link" ? "Broken Link" : "Request"}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              req.status === "resolved"
                                ? "bg-green-100 text-green-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {req.status}
                          </span>
                          <h4 className="font-bold text-slate-900 text-sm">{req.title}</h4>
                        </div>
                        {req.details && <p className="text-xs text-slate-500">{req.details}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => openAddForm(req.title)}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 text-xs font-bold hover:bg-blue-100"
                        >
                          + Add
                        </button>
                        <button
                          onClick={() => handleToggleRequestStatus(req)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
                        >
                          {req.status === "pending" ? "Resolve" : "Reopen"}
                        </button>
                        <button
                          onClick={() => handleDeleteRequest(req.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100"
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ANNOUNCEMENTS */}
          {activeTab === "announcement" && (
            <form
              onSubmit={handlePushAnnouncement}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-black text-slate-900 text-sm uppercase">
                    Push Announcement
                  </h3>
                  <p className="text-xs text-slate-500">
                    Create an announcement and choose exactly when and where visitors see it.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase self-start ${
                    announcementForm.enabled
                      ? "bg-green-100 text-green-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      announcementForm.enabled ? "bg-green-500 animate-pulse" : "bg-slate-400"
                    }`}
                  ></span>
                  {announcementForm.enabled ? "Live" : "Inactive"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Announcement Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. New Doraemon Movie Added!"
                    value={announcementForm.title}
                    onChange={(e) =>
                      setAnnouncementForm({ ...announcementForm, title: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Message
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Write your announcement message..."
                    value={announcementForm.message}
                    onChange={(e) =>
                      setAnnouncementForm({ ...announcementForm, message: e.target.value })
                    }
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Button Text (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Watch Now"
                    value={announcementForm.buttonText}
                    onChange={(e) =>
                      setAnnouncementForm({
                        ...announcementForm,
                        buttonText: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    Link URL (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="https://t.me/..."
                    value={announcementForm.link}
                    onChange={(e) =>
                      setAnnouncementForm({ ...announcementForm, link: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {/* WHERE (PLACEMENT) */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                  Where should it appear?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(
                    [
                      { id: "popup", label: "Pop-up Modal", icon: "fa-window-restore" },
                      { id: "top", label: "Top Banner", icon: "fa-arrow-up" },
                      { id: "bottom", label: "Bottom Bar", icon: "fa-arrow-down" },
                      { id: "side", label: "Side Card", icon: "fa-square-caret-left" },
                    ] as { id: AnnouncementPlacement; label: string; icon: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setAnnouncementForm({ ...announcementForm, placement: opt.id })
                      }
                      className={`p-3 rounded-xl border-2 text-left transition-all flex items-center gap-2.5 ${
                        announcementForm.placement === opt.id
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : "border-slate-100 bg-slate-50 text-slate-600 hover:border-slate-200"
                      }`}
                    >
                      <i className={`fa-solid ${opt.icon}`}></i>
                      <span className="text-xs font-bold">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* WHEN (TIMING) */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                  When should it appear?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: "after_instagram",
                        label: "After Instagram Popup",
                        desc: "Shows right after user closes Instagram popup",
                      },
                      {
                        id: "immediate",
                        label: "Immediately",
                        desc: "Shows as soon as page loads",
                      },
                      {
                        id: "delay_5s",
                        label: "After 5 Seconds",
                        desc: "Waits 5 seconds before appearing",
                      },
                    ] as { id: AnnouncementTiming; label: string; desc: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setAnnouncementForm({ ...announcementForm, timing: opt.id })
                      }
                      className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                        announcementForm.timing === opt.id
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : "border-slate-100 bg-slate-50 text-slate-600 hover:border-slate-200"
                      }`}
                    >
                      <div className="text-xs font-black mb-0.5">{opt.label}</div>
                      <div className="text-[11px] opacity-75">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={pushingAnnouncement}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-6 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2"
                >
                  <i className="fa-solid fa-paper-plane"></i>
                  {pushingAnnouncement ? "Pushing..." : "Push Announcement Live"}
                </button>
                {announcementForm.enabled && (
                  <button
                    type="button"
                    disabled={pushingAnnouncement}
                    onClick={handleDisableAnnouncement}
                    className="bg-red-50 hover:bg-red-100 text-red-600 px-5 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider"
                  >
                    Turn Off
                  </button>
                )}
              </div>
            </form>
          )}

          {/* TAB 6: ADSENSE & SITE SETTINGS */}
          {activeTab === "settings" && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6"
            >
              <div>
                <h3 className="font-black text-slate-900 text-sm uppercase mb-1">
                  Google AdSense Slots (ca-pub-1880209350657938)
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Toggle ad placements and paste your AdSense Unit Slot IDs when ready.
                </p>

                <div className="space-y-3">
                  {(
                    [
                      { key: "belowHero", label: "Below Search Hero" },
                      { key: "betweenResults", label: "Between Best Match & Related Results" },
                      { key: "aboveFooter", label: "Above Footer / Disclaimer" },
                    ] as const
                  ).map(({ key, label }) => (
                    <div
                      key={key}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100"
                    >
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settingsForm.adSlots[key]}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              adSlots: {
                                ...settingsForm.adSlots,
                                [key]: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 accent-blue-600"
                        />
                        <span className="text-xs font-bold text-slate-800">{label}</span>
                      </label>
                      <input
                        type="text"
                        placeholder="AdSense Slot ID (e.g. 1234567890)"
                        value={settingsForm.adSlotIds[key]}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            adSlotIds: {
                              ...settingsForm.adSlotIds,
                              [key]: e.target.value,
                            },
                          })
                        }
                        className="sm:w-64 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5 space-y-4">
                <h3 className="font-black text-slate-900 text-sm uppercase">
                  Announcement & Social Links
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Top Banner Text
                    </label>
                    <input
                      type="text"
                      value={settingsForm.announcementText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, announcementText: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Top Banner Link
                    </label>
                    <input
                      type="text"
                      value={settingsForm.announcementLink}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, announcementLink: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Telegram Channel URL
                    </label>
                    <input
                      type="text"
                      value={settingsForm.telegramLink}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, telegramLink: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Instagram URL
                    </label>
                    <input
                      type="text"
                      value={settingsForm.instagramLink}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, instagramLink: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-6 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider"
              >
                {savingSettings ? "Saving Settings..." : "Save Site & AdSense Settings"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
