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
  DEFAULT_COLLECTIONS,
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
  return {
    id,
    collectionId: data.collectionId || "",
    date: data.date || "",
    durationSeconds: data.durationSeconds || 0,
    videoDurationSeconds: data.videoDurationSeconds || 0,
    videoUrl: data.videoUrl || "",
    localBlobKey: data.localBlobKey || "",
    sizeBytes: data.sizeBytes || 0,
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
  input: Omit<CollectionSession, "id" | "createdAt">
): Promise<CollectionSession> {
  const session: CollectionSession = {
    id: generateId("cs"),
    collectionId: input.collectionId,
    date: input.date,
    durationSeconds: Math.max(300, Math.round(input.durationSeconds)),
    videoDurationSeconds: Math.max(1, Math.round(input.videoDurationSeconds)),
    videoUrl: input.videoUrl,
    localBlobKey: input.localBlobKey,
    sizeBytes: Math.max(0, Math.round(input.sizeBytes)),
    createdAt: Date.now(),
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

export async function updateCollectionSessionVideoUrl(
  uid: string,
  sessionId: string,
  videoUrl: string
): Promise<void> {
  if (isFirebaseConfigured) {
    await updateDoc(doc(db, "users", uid, "collectionSessions", sessionId), {
      videoUrl,
    });
  } else {
    const existing = await loadCollectionSessions(uid);
    const key = localSessionsKey(uid);
    localStorage.setItem(
      key,
      JSON.stringify(
        existing.map((s) => (s.id === sessionId ? { ...s, videoUrl } : s))
      )
    );
    notifyLocalCollectionsChange(key);
  }
}

/**
 * Retries uploading any locally-cached time-lapse videos that were recorded while
 * offline or when Vercel Blob was temporarily unreachable, then updates Firestore
 * so every other device under this login receives the playable videoUrl in real time.
 */
export async function syncPendingLocalVideos(
  uid: string,
  sessions: CollectionSession[]
): Promise<void> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  const pending = sessions.filter((s) => !s.videoUrl && s.localBlobKey);
  for (const session of pending) {
    if (inFlightVideoUploads.has(session.id)) continue;
    inFlightVideoUploads.add(session.id);

    try {
      const blob = await getLocalVideoBlob(session.localBlobKey);
      if (!blob) continue;

      const ext = blob.type.includes("mp4") ? "mp4" : "webm";
      const file = new File([blob], `${session.localBlobKey}.${ext}`, {
        type: blob.type || "video/webm",
      });
      const uploaded = await upload(
        `timelapses/${session.collectionId}/${session.localBlobKey}.${ext}`,
        file,
        {
          access: "public",
          handleUploadUrl: "/api/collections/upload",
        }
      );
      if (uploaded.url) {
        await updateCollectionSessionVideoUrl(uid, session.id, uploaded.url);
      }
    } catch {
      // Retry on next snapshot or reconnect
    } finally {
      inFlightVideoUploads.delete(session.id);
    }
  }
}

export async function deleteCollectionSession(
  uid: string,
  session: CollectionSession
): Promise<void> {
  if (session.localBlobKey) {
    await deleteLocalVideo(session.localBlobKey);
  }
  if (session.videoUrl && session.videoUrl.includes("vercel-storage.com")) {
    void fetch("/api/collections/delete-video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: session.videoUrl }),
    });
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
