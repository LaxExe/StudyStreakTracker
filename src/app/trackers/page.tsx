"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ACCENT_PALETTE, Category } from "@/types/tracker";
import {
  createCategory,
  deleteCategory,
  loadCategories,
  updateCategory,
} from "@/lib/store";
import { Plus, Trash2, Check, Pencil, X } from "lucide-react";

export default function TrackersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Create form
  const [name, setName] = useState("");
  const [color, setColor] = useState(ACCENT_PALETTE[0].hex);
  const [keywordsText, setKeywordsText] = useState("");
  const [pointsPerHour, setPointsPerHour] = useState("1");
  const [saving, setSaving] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");
  const [editKeywords, setEditKeywords] = useState("");
  const [editPph, setEditPph] = useState("1");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  const fetchCategories = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const cats = await loadCategories(user.uid);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void fetchCategories();
    }
  }, [user, fetchCategories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setSaving(true);
    try {
      const keywords = keywordsText
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);
      const created = await createCategory(user.uid, {
        name: name.trim(),
        color,
        keywords,
        pointsPerHour: Number.parseFloat(pointsPerHour) || 1,
      });
      setCategories((prev) => [...prev, created]);
      setName("");
      setKeywordsText("");
      setPointsPerHour("1");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditColor(cat.color);
    setEditKeywords(cat.keywords.join(", "));
    setEditPph(String(cat.pointsPerHour));
  };

  const saveEdit = async (categoryId: string) => {
    if (!user || !editName.trim()) return;
    const keywords = editKeywords
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    const pph = Math.max(0.1, Math.min(100, Number.parseFloat(editPph) || 1));

    await updateCategory(user.uid, categoryId, {
      name: editName.trim(),
      color: editColor,
      keywords,
      pointsPerHour: pph,
    });
    setCategories((prev) =>
      prev.map((c) =>
        c.id === categoryId
          ? {
              ...c,
              name: editName.trim(),
              color: editColor,
              keywords,
              pointsPerHour: pph,
            }
          : c
      )
    );
    setEditingId(null);
  };

  const handleDelete = async (categoryId: string) => {
    if (!user || categories.length <= 1) return;
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    await deleteCategory(user.uid, categoryId);
  };

  if (authLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs font-mono text-[#737373]">
        Loading...
      </div>
    );
  }

  return (
    <div className="py-5 sm:py-6 space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-semibold tracking-tight text-[#171717]">
          Activity Trackers
        </h1>
        <span className="text-[11px] font-mono text-[#737373]">
          {categories.length} active
        </span>
      </div>

      {/* New Tracker Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-[#d8dee4] rounded-[6px] p-4 space-y-3 shadow-2xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#737373] mb-1">
              Tracker name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Gym, LeetCode, Music..."
              required
              className="w-full h-8 px-2.5 text-xs bg-[#fafafa] border border-[#d8dee4] rounded-[4px] focus:outline-none focus:bg-white focus:border-[#171717]"
            />
          </div>

          <div className="sm:col-span-6">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#737373] mb-1">
              Voice keywords (comma-separated)
            </label>
            <input
              type="text"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              placeholder="gym, bench, cardio, lifting"
              className="w-full h-8 px-2.5 text-xs font-mono bg-[#fafafa] border border-[#d8dee4] rounded-[4px] focus:outline-none focus:bg-white focus:border-[#171717]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#737373] mb-1">
              Pts / hr
            </label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="100"
              value={pointsPerHour}
              onChange={(e) => setPointsPerHour(e.target.value)}
              className="w-full h-8 px-2.5 text-xs font-mono bg-[#fafafa] border border-[#d8dee4] rounded-[4px] focus:outline-none focus:bg-white focus:border-[#171717]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5">
            {ACCENT_PALETTE.map((opt) => (
              <button
                key={opt.hex}
                type="button"
                onClick={() => setColor(opt.hex)}
                title={opt.name}
                className={`w-5 h-5 rounded-[4px] border transition-transform active:scale-95 cursor-pointer flex items-center justify-center ${
                  color === opt.hex
                    ? "border-[#171717] scale-110"
                    : "border-black/15"
                }`}
                style={{ backgroundColor: opt.hex }}
              >
                {color === opt.hex && (
                  <Check className="w-3 h-3 text-white stroke-[3]" />
                )}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[6px] transition-all active:scale-95 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add tracker</span>
          </button>
        </div>
      </form>

      {/* Tracker List */}
      {loading ? (
        <div className="bg-white border border-[#d8dee4] rounded-[6px] py-12 text-center text-xs font-mono text-[#a8a8a8]">
          Loading trackers...
        </div>
      ) : (
        <div className="bg-white border border-[#d8dee4] rounded-[6px] divide-y divide-[#ebebeb] shadow-2xs">
          {categories.map((cat) => {
            const isEditing = editingId === cat.id;
            return (
              <div key={cat.id} className="p-3.5 sm:p-4">
                {isEditing ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="sm:col-span-3 h-8 px-2.5 text-xs bg-[#fafafa] border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
                      />
                      <input
                        type="text"
                        value={editKeywords}
                        onChange={(e) => setEditKeywords(e.target.value)}
                        className="sm:col-span-7 h-8 px-2.5 text-xs font-mono bg-[#fafafa] border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
                      />
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="100"
                        value={editPph}
                        onChange={(e) => setEditPph(e.target.value)}
                        className="sm:col-span-2 h-8 px-2.5 text-xs font-mono bg-[#fafafa] border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {ACCENT_PALETTE.map((opt) => (
                          <button
                            key={opt.hex}
                            type="button"
                            onClick={() => setEditColor(opt.hex)}
                            className={`w-4 h-4 rounded-[3px] border cursor-pointer ${
                              editColor === opt.hex
                                ? "border-[#171717] scale-110"
                                : "border-black/15"
                            }`}
                            style={{ backgroundColor: opt.hex }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#525252] bg-[#f6f8fa] border border-[#d8dee4] rounded-[4px] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveEdit(cat.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-white bg-[#2da44e] border border-[#1b7f37] rounded-[4px] cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-[3px] shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-sm font-medium text-[#171717]">
                          {cat.name}
                        </span>
                        <span className="text-[11px] font-mono text-[#737373] bg-[#f6f8fa] border border-[#ebebeb] px-1.5 py-0.5 rounded-[4px]">
                          {cat.pointsPerHour} pt/hr
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {cat.keywords.slice(0, 12).map((kw) => (
                          <span
                            key={kw}
                            className="text-[10px] font-mono text-[#525252] bg-[#fafafa] border border-[#ebebeb] px-1.5 py-0.5 rounded-[3px]"
                          >
                            {kw}
                          </span>
                        ))}
                        {cat.keywords.length > 12 && (
                          <span className="text-[10px] font-mono text-[#a8a8a8] px-1 py-0.5">
                            +{cat.keywords.length - 12}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        title="Edit tracker"
                        className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#f6f8fa] rounded-[4px] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(cat.id)}
                          title="Delete tracker"
                          className="p-1.5 text-[#737373] hover:text-[#cf222e] hover:bg-[#ffebe9] rounded-[4px] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
