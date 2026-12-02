// IndexedDB helper for crash-safe live recording chunks and local video fallback

const DB_NAME = "leaflog_timelapse_db";
const DB_VERSION = 1;
const VIDEOS_STORE = "videos";
const DRAFTS_STORE = "draft_chunks";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(VIDEOS_STORE)) {
        db.createObjectStore(VIDEOS_STORE);
      }
      if (!db.objectStoreNames.contains(DRAFTS_STORE)) {
        db.createObjectStore(DRAFTS_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalVideo(key: string, blob: Blob): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(VIDEOS_STORE, "readwrite");
    tx.objectStore(VIDEOS_STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalVideoBlob(key: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(VIDEOS_STORE, "readonly");
      const req = tx.objectStore(VIDEOS_STORE).get(key);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteLocalVideo(key: string): Promise<void> {
  if (!key) return;
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(VIDEOS_STORE, "readwrite");
      tx.objectStore(VIDEOS_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export interface RecordingDraftBuffer {
  collectionId: string;
  targetSessionId?: string;
  startedAt: number;
  elapsedSeconds: number;
  breakSeconds?: number;
  mimeType: string;
  frames?: Blob[]; // compact JPEG snapshots captured every 4s (true 120x)
  chunks?: Blob[]; // legacy MediaRecorder chunks fallback
}

export async function saveDraftBuffer(
  buffer: RecordingDraftBuffer
): Promise<void> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DRAFTS_STORE, "readwrite");
      tx.objectStore(DRAFTS_STORE).put(buffer, "active");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // non-fatal
  }
}

export async function loadDraftBuffer(): Promise<RecordingDraftBuffer | null> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DRAFTS_STORE, "readonly");
      const req = tx.objectStore(DRAFTS_STORE).get("active");
      req.onsuccess = () =>
        resolve((req.result as RecordingDraftBuffer) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearDraftBuffer(): Promise<void> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DRAFTS_STORE, "readwrite");
      tx.objectStore(DRAFTS_STORE).delete("active");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
