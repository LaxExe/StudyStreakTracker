import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy,
  Unsubscribe,
} from "firebase/firestore";
import { upload } from "@vercel/blob/client";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import { slugify } from "@/lib/store";
import {
  Collection,
  CollectionSession,
  CollectionVideoSegment,
  DEFAULT_COLLECTIONS,
  getSessionSegments,
} from "@/types/collection";
import { deleteLocalVideo, getLocalVideoBlob } from "@/lib/videoDb";

function localCollectionsKey(uid: string) {
  return `leaflog_collections_${uid}`;
}

function localSessionsKey(uid: string) {
  return `leaflog_collection_sessions_${uid}`;
}

const LOCAL_COLLECTIONS_EVENT = "leaflog_local_collections_change";
const inFlightVideoUploads = new Set<string>();
let isPruningCloudFootage = false;

export const CLOUD_STORAGE_PRUNE_THRESHOLD_BYTES = 800 * 1024 * 1024; // 800 MB auto-prune trigger
export const CLOUD_STORAGE_TARGET_BYTES = 750 * 1024 * 1024; // prune down to 750 MB for headroom

export function computeCloudStorageBytes(sessions: CollectionSession[]): number {
  let total = 0;
  for (const session of sessions) {
    const segments = getSessionSegments(session);
    for (const seg of segments) {
      if (seg.videoUrl && seg.sizeBytes > 0) {
        total += seg.sizeBytes;
      }
    }
  }
  return total;
}

export function formatStorageMB(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1 && bytes > 0) return "0.1 MB";
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

function notifyLocalCollectionsChange(key: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(LOCAL_COLLECTIONS_EVENT, { detail: { key } })
    );
  }
}

function mapCollectionDoc(id: string, data: Partial<Collection>): Collection {
  return {
    id,
    name: data.name || "Collection",
    color: data.color || "#2da44e",
    maxDailyHours: data.maxDailyHours || 4,
    createdAt: data.createdAt || Date.now(),
  };
}

function mapSessionDoc(
  id: string,
  data: Partial<CollectionSession>
): CollectionSession {
  const segments = Array.isArray(data.segments)
    ? data.segments.map((seg) => ({
        videoUrl: seg?.videoUrl || "",
        localBlobKey: seg?.localBlobKey || "",
        durationSeconds: seg?.durationSeconds || 0,
        videoDurationSeconds: seg?.videoDurationSeconds || 1,
        sizeBytes: seg?.sizeBytes || 0,
        ...(typeof seg?.breakSeconds === "number" && seg.breakSeconds > 0
          ? { breakSeconds: Math.round(seg.breakSeconds) }
          : {}),
        createdAt: seg?.createdAt || data.createdAt || Date.now(),
      }))
    : undefined;

  return {
    id,
    collectionId: data.collectionId || "",
    date: data.date || "",
    durationSeconds: data.durationSeconds || 0,
    videoDurationSeconds: data.videoDurationSeconds || 0,
    videoUrl: data.videoUrl || "",
    localBlobKey: data.localBlobKey || "",
    sizeBytes: data.sizeBytes || 0,
    ...(typeof data.breakSeconds === "number" && data.breakSeconds > 0
      ? { breakSeconds: Math.round(data.breakSeconds) }
      : {}),
    ...(segments && segments.length > 0 ? { segments } : {}),
    createdAt: data.createdAt || Date.now(),
  };
}

async function seedDefaultCollectionsFirestore(
  uid: string
): Promise<Collection[]> {
  const seeded: Collection[] = [];
  const baseTime = Date.now();
  const batch = writeBatch(db);
  for (let i = 0; i < DEFAULT_COLLECTIONS.length; i++) {
    const item = DEFAULT_COLLECTIONS[i];
    // Deterministic ID prevents duplicate default collections when two devices log in simultaneously
    const id = `col_${slugify(item.name)}`;
    const col: Collection = { id, ...item, createdAt: baseTime + i };
    batch.set(doc(db, "users", uid, "collections", id), {
      name: col.name,
      color: col.color,
      maxDailyHours: col.maxDailyHours,
      createdAt: col.createdAt,
    });
    seeded.push(col);
  }
  await batch.commit();
  return seeded;
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export async function loadCollections(uid: string): Promise<Collection[]> {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "collections");
    const q = query(colRef, orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map((d) =>
        mapCollectionDoc(d.id, d.data() as Partial<Collection>)
      );
    }

    return seedDefaultCollectionsFirestore(uid);
  }

  try {
    const raw = localStorage.getItem(localCollectionsKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Collection[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }

  const baseTime = Date.now();
  const seeded: Collection[] = DEFAULT_COLLECTIONS.map((item, idx) => ({
    id: `col_${idx}`,
    ...item,
    createdAt: baseTime + idx,
  }));
  localStorage.setItem(localCollectionsKey(uid), JSON.stringify(seeded));
  return seeded;
}

export function subscribeCollections(
  uid: string,
  onData: (collections: Collection[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "collections");
    const q = query(colRef, orderBy("createdAt", "asc"));
    let hasAttemptedSeed = false;

    return onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          onData(
            snap.docs.map((d) =>
              mapCollectionDoc(d.id, d.data() as Partial<Collection>)
            )
          );
          return;
        }
        if (!snap.metadata.fromCache && !hasAttemptedSeed) {
          hasAttemptedSeed = true;
          void seedDefaultCollectionsFirestore(uid).catch((err) => {
            onError?.(err instanceof Error ? err : new Error(String(err)));
          });
        }
      },
      (err) => onError?.(err)
    );
  }

  const key = localCollectionsKey(uid);
  const emit = () => {
    void loadCollections(uid).then(onData);
  };
  emit();

  const onStorage = (e: StorageEvent) => {
    if (e.key === key) emit();
  };
  const onLocal = (e: Event) => {
    const detail = (e as CustomEvent<{ key: string }>).detail;
    if (detail?.key === key) emit();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCAL_COLLECTIONS_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_COLLECTIONS_EVENT, onLocal);
  };
}

export function subscribeCollectionSessions(
  uid: string,
  onData: (sessions: CollectionSession[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "collectionSessions");
    const q = query(colRef, orderBy("createdAt", "desc"));
    return onSnapshot(
      q,
      (snap) => {
        onData(
          snap.docs.map((d) =>
            mapSessionDoc(d.id, d.data() as Partial<CollectionSession>)
          )
        );
      },
      (err) => onError?.(err)
    );
  }

  const key = localSessionsKey(uid);
  const emit = () => {
    void loadCollectionSessions(uid).then(onData);
  };
  emit();

  const onStorage = (e: StorageEvent) => {
    if (e.key === key) emit();
  };
  const onLocal = (e: Event) => {
    const detail = (e as CustomEvent<{ key: string }>).detail;
    if (detail?.key === key) emit();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCAL_COLLECTIONS_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_COLLECTIONS_EVENT, onLocal);
  };
}

export async function createCollection(
  uid: string,
  input: { name: string; color: string; maxDailyHours: number }
): Promise<Collection> {
  const col: Collection = {
    id: generateId("col"),
    name: input.name.trim().slice(0, 50),
    color: input.color,
    maxDailyHours: Math.max(0.5, Math.min(16, Number(input.maxDailyHours) || 4)),
    createdAt: Date.now(),
  };

  if (isFirebaseConfigured) {
    await setDoc(doc(db, "users", uid, "collections", col.id), {
      name: col.name,
      color: col.color,
      maxDailyHours: col.maxDailyHours,
      createdAt: col.createdAt,
    });
  } else {
    const existing = await loadCollections(uid);
    const key = localCollectionsKey(uid);
    localStorage.setItem(key, JSON.stringify([...existing, col]));
    notifyLocalCollectionsChange(key);
  }
  return col;
}

export async function deleteCollection(
  uid: string,
  collectionId: string
): Promise<void> {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, "users", uid, "collections", collectionId));
  } else {
    const existing = await loadCollections(uid);
    const key = localCollectionsKey(uid);
    localStorage.setItem(
      key,
      JSON.stringify(existing.filter((c) => c.id !== collectionId))
    );
    notifyLocalCollectionsChange(key);
  }
}

export async function loadCollectionSessions(
  uid: string
): Promise<CollectionSession[]> {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "collectionSessions");
    const q = query(colRef, orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Partial<CollectionSession>;
      return {
        id: d.id,
        collectionId: data.collectionId || "",
        date: data.date || "",
        durationSeconds: data.durationSeconds || 0,
        videoDurationSeconds: data.videoDurationSeconds || 0,
        videoUrl: data.videoUrl || "",
        localBlobKey: data.localBlobKey || "",
        sizeBytes: data.sizeBytes || 0,
        createdAt: data.createdAt || Date.now(),
      };
    });
  }

  try {
    const raw = localStorage.getItem(localSessionsKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as CollectionSession[];
      if (Array.isArray(parsed)) {
        return parsed.sort((a, b) => b.createdAt - a.createdAt);
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export async function createCollectionSession(
  uid: string,
  input: Omit<CollectionSession, "id" | "createdAt" | "segments">
): Promise<CollectionSession> {
  const now = Date.now();
  const cleanBreak = Math.max(0, Math.round(input.breakSeconds || 0));
  const firstSegment: CollectionVideoSegment = {
    videoUrl: input.videoUrl,
    localBlobKey: input.localBlobKey,
    durationSeconds: Math.max(300, Math.round(input.durationSeconds)),
    videoDurationSeconds: Math.max(1, Math.round(input.videoDurationSeconds)),
    sizeBytes: Math.max(0, Math.round(input.sizeBytes)),
    ...(cleanBreak > 0 ? { breakSeconds: cleanBreak } : {}),
    createdAt: now,
  };
  const session: CollectionSession = {
    id: generateId("cs"),
    collectionId: input.collectionId,
    date: input.date,
    durationSeconds: firstSegment.durationSeconds,
    videoDurationSeconds: firstSegment.videoDurationSeconds,
    videoUrl: firstSegment.videoUrl,
    localBlobKey: firstSegment.localBlobKey,
    sizeBytes: firstSegment.sizeBytes,
    ...(cleanBreak > 0 ? { breakSeconds: cleanBreak } : {}),
    segments: [firstSegment],
    createdAt: now,
  };

  if (isFirebaseConfigured) {
    await setDoc(doc(db, "users", uid, "collectionSessions", session.id), {
      collectionId: session.collectionId,
      date: session.date,
      durationSeconds: session.durationSeconds,
      videoDurationSeconds: session.videoDurationSeconds,
      videoUrl: session.videoUrl,
      localBlobKey: session.localBlobKey,
      sizeBytes: session.sizeBytes,
      breakSeconds: cleanBreak,
      segments: session.segments,
      createdAt: session.createdAt,
    });
  } else {
    const existing = await loadCollectionSessions(uid);
    const key = localSessionsKey(uid);
    localStorage.setItem(key, JSON.stringify([session, ...existing]));
    notifyLocalCollectionsChange(key);
  }

  return session;
}

/**
 * Appends a newly recorded continuation clip onto an existing CollectionSession
 * so users can close the app and resume any recording of their choice.
 */
export async function appendCollectionSessionSegment(
  uid: string,
  existingSession: CollectionSession,
  input: Omit<CollectionVideoSegment, "createdAt">
): Promise<CollectionSession> {
  const addedDuration = Math.max(10, Math.round(input.durationSeconds));
  const addedVideoDuration = Math.max(1, Math.round(input.videoDurationSeconds));
  const addedSize = Math.max(0, Math.round(input.sizeBytes));
  const addedBreak = Math.max(0, Math.round(input.breakSeconds || 0));

  const newSegment: CollectionVideoSegment = {
    videoUrl: input.videoUrl,
    localBlobKey: input.localBlobKey,
    durationSeconds: addedDuration,
    videoDurationSeconds: addedVideoDuration,
    sizeBytes: addedSize,
    ...(addedBreak > 0 ? { breakSeconds: addedBreak } : {}),
    createdAt: Date.now(),
  };

  const prevSegments = getSessionSegments(existingSession);
  const nextSegments = [...prevSegments, newSegment];
  const nextDuration = existingSession.durationSeconds + addedDuration;
  const nextVideoDuration =
    existingSession.videoDurationSeconds + addedVideoDuration;
  const nextSizeBytes = existingSession.sizeBytes + addedSize;
  const nextBreakSeconds = (existingSession.breakSeconds || 0) + addedBreak;

  const updated: CollectionSession = {
    ...existingSession,
    durationSeconds: nextDuration,
    videoDurationSeconds: nextVideoDuration,
    sizeBytes: nextSizeBytes,
    breakSeconds: nextBreakSeconds,
    segments: nextSegments,
  };

  if (isFirebaseConfigured) {
    await updateDoc(
      doc(db, "users", uid, "collectionSessions", existingSession.id),
      {
        durationSeconds: nextDuration,
        videoDurationSeconds: nextVideoDuration,
        sizeBytes: nextSizeBytes,
        breakSeconds: nextBreakSeconds,
        segments: nextSegments,
      }
    );
  } else {
    const existing = await loadCollectionSessions(uid);
    const key = localSessionsKey(uid);
    localStorage.setItem(
      key,
      JSON.stringify(
        existing.map((s) => (s.id === existingSession.id ? updated : s))
      )
    );
    notifyLocalCollectionsChange(key);
  }

  return updated;
}

export async function updateCollectionSessionVideoUrl(
  uid: string,
  sessionId: string,
  videoUrl: string,
  segments?: CollectionVideoSegment[]
): Promise<void> {
  const patch: Record<string, unknown> = { videoUrl };
  if (segments && segments.length > 0) {
    patch.segments = segments;
  }

  if (isFirebaseConfigured) {
    await updateDoc(doc(db, "users", uid, "collectionSessions", sessionId), patch);
  } else {
    const existing = await loadCollectionSessions(uid);
    const key = localSessionsKey(uid);
    localStorage.setItem(
      key,
      JSON.stringify(
        existing.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                videoUrl,
                ...(segments && segments.length > 0 ? { segments } : {}),
              }
            : s
        )
      )
    );
    notifyLocalCollectionsChange(key);
  }
}

/**
 * Retries uploading any locally-cached time-lapse videos (across all segments)
 * that were recorded while offline or when Vercel Blob was temporarily unreachable,
 * then updates Firestore so every other device receives the playable URLs live.
 */
export async function syncPendingLocalVideos(
  uid: string,
  sessions: CollectionSession[]
): Promise<void> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  for (const session of sessions) {
    const segments = getSessionSegments(session);
    const hasPending = segments.some((seg) => !seg.videoUrl && seg.localBlobKey);
    if (!hasPending) continue;
    if (inFlightVideoUploads.has(session.id)) continue;
    inFlightVideoUploads.add(session.id);

    try {
      let changed = false;
      const nextSegments: CollectionVideoSegment[] = [];

      for (const seg of segments) {
        if (!seg.videoUrl && seg.localBlobKey) {
          const blob = await getLocalVideoBlob(seg.localBlobKey);
          if (blob) {
            const ext = blob.type.includes("mp4") ? "mp4" : "webm";
            const file = new File([blob], `${seg.localBlobKey}.${ext}`, {
              type: blob.type || "video/webm",
            });
            const uploaded = await upload(
              `timelapses/${session.collectionId}/${seg.localBlobKey}.${ext}`,
              file,
              {
                access: "public",
                handleUploadUrl: "/api/collections/upload",
              }
            );
            if (uploaded.url) {
              nextSegments.push({ ...seg, videoUrl: uploaded.url });
              changed = true;
              continue;
            }
          }
        }
        nextSegments.push(seg);
      }

      if (changed) {
        const primaryUrl = nextSegments[0]?.videoUrl || session.videoUrl || "";
        await updateCollectionSessionVideoUrl(
          uid,
          session.id,
          primaryUrl,
          nextSegments
        );
      }
    } catch {
      // Retry on next snapshot or reconnect
    } finally {
      inFlightVideoUploads.delete(session.id);
    }
  }
}

/**
 * Automatically deletes the oldest cloud video footage once total cloud storage
 * exceeds 800 MB, bringing usage back down to ~750 MB.
 * Only video files are removed — session hours, breaks, calendar cells, and plant
 * growth remain 100% intact.
 */
export async function pruneOldCloudFootage(
  uid: string,
  sessions: CollectionSession[],
  protectSessionId?: string
): Promise<number> {
  if (isPruningCloudFootage) return 0;
  let totalBytes = computeCloudStorageBytes(sessions);
  if (totalBytes <= CLOUD_STORAGE_PRUNE_THRESHOLD_BYTES) return 0;

  isPruningCloudFootage = true;
  let prunedSessions = 0;

  try {
    const candidates = sessions
      .filter(
        (s) =>
          s.id !== protectSessionId &&
          getSessionSegments(s).some((seg) => Boolean(seg.videoUrl))
      )
      .sort((a, b) => a.createdAt - b.createdAt);

    for (const session of candidates) {
      if (totalBytes <= CLOUD_STORAGE_TARGET_BYTES) break;

      const prevSegments = getSessionSegments(session);
      const freedBytes = prevSegments.reduce(
        (acc, seg) => acc + (seg.videoUrl ? seg.sizeBytes || 0 : 0),
        0
      );

      const remoteUrls = new Set<string>();
      const localKeys = new Set<string>();
      if (session.videoUrl) remoteUrls.add(session.videoUrl);
      if (session.localBlobKey) localKeys.add(session.localBlobKey);
      for (const seg of prevSegments) {
        if (seg.videoUrl) remoteUrls.add(seg.videoUrl);
        if (seg.localBlobKey) localKeys.add(seg.localBlobKey);
      }

      for (const url of remoteUrls) {
        if (url.includes("vercel-storage.com")) {
          try {
            await fetch("/api/collections/delete-video", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ url }),
            });
          } catch {
            // best-effort blob cleanup
          }
        }
      }

      for (const key of localKeys) {
        await deleteLocalVideo(key);
      }

      const clearedSegments: CollectionVideoSegment[] = prevSegments.map(
        (seg) => ({
          ...seg,
          videoUrl: "",
          localBlobKey: "",
          sizeBytes: 0,
        })
      );

      if (isFirebaseConfigured) {
        await updateDoc(
          doc(db, "users", uid, "collectionSessions", session.id),
          {
            videoUrl: "",
            localBlobKey: "",
            sizeBytes: 0,
            segments: clearedSegments,
          }
        );
      } else {
        const existing = await loadCollectionSessions(uid);
        const key = localSessionsKey(uid);
        localStorage.setItem(
          key,
          JSON.stringify(
            existing.map((s) =>
              s.id === session.id
                ? {
                    ...s,
                    videoUrl: "",
                    localBlobKey: "",
                    sizeBytes: 0,
                    segments: clearedSegments,
                  }
                : s
            )
          )
        );
        notifyLocalCollectionsChange(key);
      }

      totalBytes = Math.max(0, totalBytes - freedBytes);
      prunedSessions += 1;
    }
  } finally {
    isPruningCloudFootage = false;
  }

  return prunedSessions;
}

export async function deleteCollectionSession(
  uid: string,
  session: CollectionSession
): Promise<void> {
  const segments = getSessionSegments(session);
  const localKeys = new Set<string>();
  const remoteUrls = new Set<string>();

  if (session.localBlobKey) localKeys.add(session.localBlobKey);
  if (session.videoUrl) remoteUrls.add(session.videoUrl);
  for (const seg of segments) {
    if (seg.localBlobKey) localKeys.add(seg.localBlobKey);
    if (seg.videoUrl) remoteUrls.add(seg.videoUrl);
  }

  for (const key of localKeys) {
    await deleteLocalVideo(key);
  }
  for (const url of remoteUrls) {
    if (url.includes("vercel-storage.com")) {
      void fetch("/api/collections/delete-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
    }
  }

  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, "users", uid, "collectionSessions", session.id));
  } else {
    const existing = await loadCollectionSessions(uid);
    const key = localSessionsKey(uid);
    localStorage.setItem(
      key,
      JSON.stringify(existing.filter((s) => s.id !== session.id))
    );
    notifyLocalCollectionsChange(key);
  }
}
