"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  ACCENT_PALETTE,
  getColorForScore,
  getPlantSpeciesForColor,
  getTenStepRamp,
  isDarkScore,
} from "@/types/tracker";
import {
  buildCollectionMonthGrid,
  Collection,
  CollectionSession,
  CollectionVideoSegment,
  computeCollectionPlantState,
  DAILY_MISS_SHRINK_PCT,
  DAILY_TARGET_GROWTH_PCT,
  formatDurationShort,
  formatGrowthPercent,
  formatHoursCompact,
} from "@/types/collection";
import {
  appendCollectionSessionSegment,
  CLOUD_STORAGE_PRUNE_THRESHOLD_BYTES,
  computeCloudStorageBytes,
  createCollection,
  createCollectionSession,
  deleteCollection,
  deleteCollectionSession,
  formatStorageMB,
  pruneOldCloudFootage,
  subscribeCollections,
  subscribeCollectionSessions,
  syncPendingLocalVideos,
} from "@/lib/collectionsStore";
import { toLocalDateString } from "@/lib/stats";
import PlantIllustration from "@/components/PlantIllustration";
import TimeLapseRecorder from "@/components/TimeLapseRecorder";
import CollectionDayViewer from "@/components/CollectionDayViewer";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Check,
  Trash2,
} from "lucide-react";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CollectionsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [collections, setCollections] = useState<Collection[]>([]);
  const [sessions, setSessions] = useState<CollectionSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateString());
  const [resumeTargetSessionId, setResumeTargetSessionId] = useState<
    string | null
  >(null);
  const [confirmDeleteColId, setConfirmDeleteColId] = useState<string | null>(
    null
  );

  // Calendar month cursor
  const now = useMemo(() => new Date(), []);
  const [cursorYear, setCursorYear] = useState(now.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(now.getMonth());

  // Inline new collection form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(ACCENT_PALETTE[0].hex);
  const [newMaxHours, setNewMaxHours] = useState("4");

  const shelfRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    let colsReady = false;
    let sessReady = false;
    const checkDone = () => {
      if (colsReady && sessReady) setLoading(false);
    };

    const unsubCols = subscribeCollections(
      user.uid,
      (cols) => {
        setCollections(cols);
        setActiveIndex((prev) =>
          cols.length === 0 ? 0 : Math.min(prev, cols.length - 1)
        );
        colsReady = true;
        checkDone();
      },
      () => {
        colsReady = true;
        checkDone();
      }
    );

    const unsubSess = subscribeCollectionSessions(
      user.uid,
      (sess) => {
        setSessions(sess);
        sessReady = true;
        checkDone();
      },
      () => {
        sessReady = true;
        checkDone();
      }
    );

    return () => {
      unsubCols();
      unsubSess();
    };
  }, [user]);

  // Automatically upload any offline-recorded local videos to Vercel Blob
  // and auto-prune oldest cloud footage once total storage exceeds 800 MB
  useEffect(() => {
    if (!user || sessions.length === 0) return;
    void syncPendingLocalVideos(user.uid, sessions);
    if (computeCloudStorageBytes(sessions) > CLOUD_STORAGE_PRUNE_THRESHOLD_BYTES) {
      void pruneOldCloudFootage(user.uid, sessions);
    }

    const onOnline = () => {
      void syncPendingLocalVideos(user.uid, sessions);
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [user, sessions]);

  const cloudStorageBytes = useMemo(
    () => computeCloudStorageBytes(sessions),
    [sessions]
  );

  const activeCollection = collections[activeIndex] || collections[0] || null;

  const activeSessions = useMemo(
    () =>
      activeCollection
        ? sessions.filter((s) => s.collectionId === activeCollection.id)
        : [],
    [sessions, activeCollection]
  );

  const resumeTargetSession = useMemo(
    () =>
      resumeTargetSessionId
        ? activeSessions.find((s) => s.id === resumeTargetSessionId) || null
        : null,
    [activeSessions, resumeTargetSessionId]
  );

  const monthData = useMemo(
    () =>
      buildCollectionMonthGrid(
        activeSessions,
        activeCollection?.maxDailyHours || 4,
        cursorYear,
        cursorMonth
      ),
    [activeSessions, activeCollection, cursorYear, cursorMonth]
  );

  const baseColor = activeCollection?.color || "#2da44e";
  const tenStepRamp = useMemo(() => getTenStepRamp(baseColor), [baseColor]);

  const isCurrentMonth =
    cursorYear === now.getFullYear() && cursorMonth === now.getMonth();

  const scrollToCollection = (idx: number) => {
    const clamped = Math.max(0, Math.min(collections.length - 1, idx));
    setActiveIndex(clamped);
    if (shelfRef.current) {
      shelfRef.current.scrollTo({
        left: clamped * shelfRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  };

  const handleShelfScroll = () => {
    const el = shelfRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < collections.length) {
      setActiveIndex(idx);
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newName.trim()) return;
    const nextIdx = collections.length;
    await createCollection(user.uid, {
      name: newName.trim(),
      color: newColor,
      maxDailyHours: Number.parseFloat(newMaxHours) || 4,
    });
    setNewName("");
    setNewMaxHours("4");
    setShowNewForm(false);
    setTimeout(() => scrollToCollection(nextIdx), 80);
  };

  const handleDeleteCollection = async (colId: string) => {
    if (!user || collections.length <= 1) return;
    // Also clean up any videos belonging to this collection so no orphan blobs remain
    const colSessions = sessions.filter((s) => s.collectionId === colId);
    for (const s of colSessions) {
      await deleteCollectionSession(user.uid, s);
    }
    await deleteCollection(user.uid, colId);
    setConfirmDeleteColId(null);
  };

  const handleSessionSaved = async (payload: {
    durationSeconds: number;
    videoDurationSeconds: number;
    videoUrl: string;
    localBlobKey: string;
    sizeBytes: number;
    breakSeconds: number;
  }) => {
    if (!user || !activeCollection) return;
    const todayStr = toLocalDateString();
    const created = await createCollectionSession(user.uid, {
      collectionId: activeCollection.id,
      date: todayStr,
      ...payload,
    });
    setSelectedDate(todayStr);
    void pruneOldCloudFootage(user.uid, [created, ...sessions], created.id);
  };

  const handleSessionAppended = async (
    targetSession: CollectionSession,
    segment: Omit<CollectionVideoSegment, "createdAt">
  ) => {
    if (!user) return;
    const updated = await appendCollectionSessionSegment(
      user.uid,
      targetSession,
      segment
    );
    setSelectedDate(targetSession.date);
    setResumeTargetSessionId(null);
    const nextList = sessions.map((s) => (s.id === updated.id ? updated : s));
    void pruneOldCloudFootage(user.uid, nextList, updated.id);
  };

  const handleResumeSession = (session: CollectionSession) => {
    setResumeTargetSessionId((prev) => (prev === session.id ? null : session.id));
    if (resumeTargetSessionId !== session.id) {
      setTimeout(() => {
        recorderRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }, 40);
    }
  };

  const handleDeleteSession = async (session: CollectionSession) => {
    if (!user) return;
    if (resumeTargetSessionId === session.id) {
      setResumeTargetSessionId(null);
    }
    await deleteCollectionSession(user.uid, session);
  };

  if (authLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs font-mono text-[#737373]">
        ...
      </div>
    );
  }

  return (
    <div className="py-5 sm:py-6 space-y-6 animate-fadeIn">
      {/* 1. Swipeable Collection Plant Shelf (7-day death rule) */}
      <section className="pb-5 border-b border-[#ebebeb]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            {collections.map((col, idx) => {
              const colSessions = sessions.filter(
                (s) => s.collectionId === col.id
              );
              const pState = computeCollectionPlantState(
                colSessions,
                col.maxDailyHours
              );
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => scrollToCollection(idx)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-[4px] transition-colors cursor-pointer shrink-0 ${
                    isCurrent
                      ? "bg-[#171717] text-white"
                      : "text-[#737373] hover:text-[#171717]"
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-[1px]"
                    style={{
                      backgroundColor: pState.dead ? "#a8a29e" : col.color,
                    }}
                  />
                  <span>{col.name}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              title="New collection"
              className="p-1 text-[#737373] hover:text-[#171717] transition-colors cursor-pointer shrink-0"
            >
              {showNewForm ? (
                <X className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => scrollToCollection(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous collection"
              className="p-1 text-[#737373] hover:text-[#171717] disabled:opacity-25 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToCollection(activeIndex + 1)}
              disabled={activeIndex >= collections.length - 1}
              aria-label="Next collection"
              className="p-1 text-[#737373] hover:text-[#171717] disabled:opacity-25 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline New Collection Creator */}
        {showNewForm && (
          <form
            onSubmit={handleCreateCollection}
            className="mb-4 pb-4 border-b border-[#ebebeb] flex flex-wrap items-center gap-2.5 animate-fadeIn"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Collection name (e.g. Applying to Jobs)"
              required
              className="flex-1 min-w-[180px] h-8 px-2.5 text-xs bg-white border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
            />
            <div className="flex items-center gap-1 text-[11px] font-mono text-[#737373]">
              <span>max</span>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="16"
                value={newMaxHours}
                onChange={(e) => setNewMaxHours(e.target.value)}
                className="w-14 h-8 px-2 text-xs font-mono bg-white border border-[#d8dee4] rounded-[4px] focus:outline-none focus:border-[#171717]"
              />
              <span>h/day</span>
            </div>
            <div className="flex items-center gap-1">
              {ACCENT_PALETTE.map((opt) => (
                <button
                  key={opt.hex}
                  type="button"
                  onClick={() => setNewColor(opt.hex)}
                  title={`${opt.name} · ${opt.speciesLabel}`}
                  className={`w-5 h-5 rounded-[3px] border cursor-pointer flex items-center justify-center ${
                    newColor === opt.hex
                      ? "border-[#171717] scale-110"
                      : "border-black/15"
                  }`}
                  style={{ backgroundColor: opt.hex }}
                >
                  {newColor === opt.hex && (
                    <Check className="w-3 h-3 text-white stroke-[3]" />
                  )}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="h-8 px-3 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[4px] cursor-pointer"
            >
              Create
            </button>
          </form>
        )}

        {/* Swipeable Shelf Slides */}
        {!loading && collections.length > 0 && (
          <>
            <div
              ref={shelfRef}
              onScroll={handleShelfScroll}
              className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none"
            >
              {collections.map((col) => {
                const colSessions = sessions.filter(
                  (s) => s.collectionId === col.id
                );
                const state = computeCollectionPlantState(
                  colSessions,
                  col.maxDailyHours
                );
                const { speciesLabel } = getPlantSpeciesForColor(col.color);
                const barColor = state.dead
                  ? "#a8a29e"
                  : getColorForScore(
                      Math.max(1, Math.min(10, state.growth / 10)),
                      col.color
                    );
                const tierFill =
                  state.dead || state.growth <= 0
                    ? 0
                    : state.growth % 100 === 0
                    ? 100
                    : Math.max(4, state.growth % 100);

                return (
                  <div
                    key={col.id}
                    className="w-full shrink-0 snap-center py-2 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-4 sm:gap-8"
                  >
                    <div className="flex flex-col items-center shrink-0">
                      <PlantIllustration
                        colorHex={col.color}
                        growth={state.growth}
                        dead={state.dead}
                        size={152}
                        seed={`${col.id}:gen${state.generation}`}
                        history={state.history}
                        vitality={state.vitality}
                        droop={state.droop}
                      />
                      <div className="w-44 h-1.5 -mt-1.5 rounded-[2px] bg-[#ebe5dc] border border-[#d6ccc2]" />
                    </div>

                    <div className="w-full max-w-sm space-y-2 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-semibold text-[#171717] tracking-tight">
                            {col.name}
                          </span>
                          <span className="text-xs font-mono text-[#737373]">
                            {speciesLabel}
                            {state.generation > 1
                              ? ` #${state.generation}`
                              : ""}
                          </span>
                          <span className="text-xs font-mono text-[#a8a8a8]">
                            {state.dead ? "0%" : formatGrowthPercent(state.growth)}
                          </span>
                        </div>

                        {collections.length > 1 &&
                          (confirmDeleteColId === col.id ? (
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-mono text-[#cf222e]">
                                Delete
                                {colSessions.length > 0
                                  ? ` (${colSessions.length} vid${
                                      colSessions.length === 1 ? "" : "s"
                                    })`
                                  : ""}
                                ?
                              </span>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteColId(null)}
                                className="px-1.5 py-0.5 text-[10px] font-mono text-[#525252] bg-[#f6f8fa] border border-[#d8dee4] rounded-[3px] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteCollection(col.id)}
                                className="px-1.5 py-0.5 text-[10px] font-mono text-white bg-[#cf222e] hover:bg-[#a40e26] rounded-[3px] transition-all active:scale-95 cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteColId(col.id)}
                              title="Delete collection"
                              className="p-1 text-[#a8a8a8] hover:text-[#cf222e] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ))}
                      </div>

                      <div className="w-full h-1.5 bg-[#ebedf0] rounded-[2px] overflow-hidden">
                        <div
                          className="h-full transition-all duration-500 ease-out"
                          style={{
                            width: `${tierFill}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>

                      <p className="text-[11px] font-mono text-[#737373]">
                        {state.dead ? (
                          <span className="text-[#cf222e]">
                            Withered (missed 7d) · record to grow a new plant
                          </span>
                        ) : state.shrinkingFromBreaks ? (
                          <span className="text-[#cf222e]">
                            Shrinking today (-
                            {formatGrowthPercent(Math.abs(state.todayGain))}) ·{" "}
                            {formatDurationShort(state.todayBreakSeconds)} break
                            exceeded study
                          </span>
                        ) : state.loggedToday ? (
                          <span className="text-[#1f883d]">
                            Recorded today · +
                            {formatGrowthPercent(state.todayGain)}
                            {state.todayBreakSeconds > 0
                              ? ` · ${formatDurationShort(
                                  state.todayBreakSeconds
                                )} break`
                              : ""}
                          </span>
                        ) : state.shrinking ? (
                          <span className="text-[#9a6700]">
                            Shrinking (-{DAILY_MISS_SHRINK_PCT}%/d) · missed{" "}
                            {state.consecutiveMissed}d · {state.daysUntilDeath}d
                            left
                          </span>
                        ) : (
                          <span>
                            Record a time-lapse to grow · {col.maxDailyHours}h =
                            +{DAILY_TARGET_GROWTH_PCT}%/day
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {collections.length > 1 && (
              <div className="mt-2 flex items-center justify-center gap-1.5">
                {collections.map((col, idx) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => scrollToCollection(idx)}
                    aria-label={`View ${col.name}`}
                    className={`h-1 rounded-full transition-all cursor-pointer ${
                      idx === activeIndex
                        ? "w-4 bg-[#171717]"
                        : "w-1.5 bg-[#d8dee4]"
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* 2. Main Workspace: Hours Calendar + Day Player & Time-Lapse Recorder */}
      {activeCollection && (
        <div className="flex flex-col md:grid md:grid-cols-12 gap-6 md:gap-8 items-start">
          {/* Calendar + Clicked Day Video Viewer */}
          <div className="w-full order-1 md:order-none md:col-start-6 md:col-span-7 space-y-4">
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (cursorMonth === 0) {
                        setCursorYear((y) => y - 1);
                        setCursorMonth(11);
                      } else {
                        setCursorMonth((m) => m - 1);
                      }
                    }}
                    aria-label="Previous month"
                    className="p-1 text-[#737373] hover:text-[#171717] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <h2 className="text-xs sm:text-sm font-semibold text-[#171717] tracking-tight">
                    {monthData.monthLabel}
                  </h2>
                  <button
                    type="button"
                    disabled={isCurrentMonth}
                    onClick={() => {
                      if (cursorMonth === 11) {
                        setCursorYear((y) => y + 1);
                        setCursorMonth(0);
                      } else {
                        setCursorMonth((m) => m + 1);
                      }
                    }}
                    aria-label="Next month"
                    className="p-1 text-[#737373] hover:text-[#171717] disabled:opacity-25 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <span className="text-[11px] font-mono text-[#a8a8a8]">
                  max {activeCollection.maxDailyHours}h ·{" "}
                  {formatStorageMB(cloudStorageBytes)} / 800 MB
                </span>
              </div>

              <div className="space-y-1">
                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="text-center text-[10px] font-mono text-[#a8a8a8] pb-0.5"
                    >
                      <span className="sm:hidden">{day[0]}</span>
                      <span className="hidden sm:inline">{day}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {monthData.cells.map((cell) => {
                    const isSelected = selectedDate === cell.date;
                    const hasSessions =
                      cell.inCurrentMonth && cell.sessions.length > 0;
                    const bg = !cell.inCurrentMonth
                      ? "transparent"
                      : cell.isFuture
                      ? "#f5f5f5"
                      : getColorForScore(cell.score, baseColor);
                    const dark = hasSessions && isDarkScore(cell.score);

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        disabled={!cell.inCurrentMonth || cell.isFuture}
                        onClick={() => setSelectedDate(cell.date)}
                        title={
                          hasSessions
                            ? `${cell.date} · ${formatHoursCompact(
                                cell.totalHours
                              )}`
                            : cell.date
                        }
                        style={{ backgroundColor: bg }}
                        className={`relative h-11 sm:h-14 lg:h-15 rounded-[4px] p-1 sm:p-1.5 flex flex-col items-start justify-between text-left transition-all active:scale-95 ${
                          !cell.inCurrentMonth
                            ? "opacity-20 cursor-default"
                            : cell.isFuture
                            ? "text-[#a8a8a8] cursor-default"
                            : isSelected
                            ? "ring-2 ring-[#171717] cursor-pointer"
                            : cell.isToday
                            ? "ring-1 ring-[#171717] cursor-pointer"
                            : "hover:ring-1 hover:ring-[#737373] cursor-pointer"
                        }`}
                      >
                        <span
                          className={`text-[10px] sm:text-[11px] font-mono leading-none ${
                            dark
                              ? "text-white font-semibold"
                              : cell.isToday
                              ? "text-[#171717] font-semibold"
                              : "text-[#525252]"
                          }`}
                        >
                          {cell.dayOfMonth}
                        </span>

                        {hasSessions && (
                          <span
                            className={`text-[9px] sm:text-[10px] font-mono leading-none self-end ${
                              dark ? "text-white/90" : "text-[#171717]/80"
                            }`}
                          >
                            {formatHoursCompact(cell.totalHours)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 10-step legend */}
              <div className="flex items-center justify-end gap-1.5 text-[10px] font-mono text-[#a8a8a8] pt-1">
                <span>0h</span>
                <div className="flex items-center gap-[3px]">
                  {tenStepRamp.map((c, idx) => (
                    <span
                      key={idx}
                      className="w-[9px] h-[9px] rounded-[2px] gh-cell inline-block"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <span>{activeCollection.maxDailyHours}h+</span>
              </div>
            </section>

            {/* Clicked Day Time-Lapse Videos */}
            <CollectionDayViewer
              selectedDate={selectedDate}
              sessions={activeSessions}
              activeResumeSessionId={resumeTargetSession?.id || null}
              onResumeSession={handleResumeSession}
              onDeleteSession={handleDeleteSession}
            />
          </div>

          {/* Time-Lapse Recorder: Last on mobile, left column on iPad/Desktop */}
          <div
            ref={recorderRef}
            className="w-full order-2 md:order-none md:col-start-1 md:col-span-5 md:row-start-1"
          >
            <TimeLapseRecorder
              key={activeCollection.id}
              collection={activeCollection}
              resumeSession={resumeTargetSession}
              onCancelResume={() => setResumeTargetSessionId(null)}
              onSessionSaved={handleSessionSaved}
              onSessionAppended={handleSessionAppended}
            />
          </div>
        </div>
      )}
    </div>
  );
}
