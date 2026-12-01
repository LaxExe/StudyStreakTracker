import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  Collection,
  CollectionSession,
  DEFAULT_COLLECTIONS,
} from "@/types/collection";
import { deleteLocalVideo } from "@/lib/videoDb";

function localCollectionsKey(uid: string) {
  return `leaflog_collections_${uid}`;
}

function localSessionsKey(uid: string) {
  return `leaflog_collection_sessions_${uid}`;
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
      return snap.docs.map((d) => {
        const data = d.data() as Partial<Collection>;
        return {
          id: d.id,
          name: data.name || "Collection",
          color: data.color || "#2da44e",
          maxDailyHours: data.maxDailyHours || 4,
          createdAt: data.createdAt || Date.now(),
        };
      });
    }

    const seeded: Collection[] = [];
    const baseTime = Date.now();
    for (let i = 0; i < DEFAULT_COLLECTIONS.length; i++) {
      const item = DEFAULT_COLLECTIONS[i];
      const id = `col_${i}_${baseTime}`;
      const col: Collection = { id, ...item, createdAt: baseTime + i };
      await setDoc(doc(db, "users", uid, "collections", id), {
        name: col.name,
        color: col.color,
        maxDailyHours: col.maxDailyHours,
        createdAt: col.createdAt,
      });
      seeded.push(col);
    }
    return seeded;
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
    localStorage.setItem(
      localCollectionsKey(uid),
      JSON.stringify([...existing, col])
    );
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
    localStorage.setItem(
      localCollectionsKey(uid),
      JSON.stringify(existing.filter((c) => c.id !== collectionId))
    );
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
    localStorage.setItem(
      localSessionsKey(uid),
      JSON.stringify([session, ...existing])
    );
  }

  return session;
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
    localStorage.setItem(
      localSessionsKey(uid),
      JSON.stringify(existing.filter((s) => s.id !== session.id))
    );
  }
}
