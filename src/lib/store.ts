import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  deleteDoc,
  updateDoc,
  writeBatch,
  query,
  orderBy,
  Unsubscribe,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  ActivityLog,
  Category,
  DEFAULT_CATEGORIES,
} from "@/types/tracker";

function localCategoriesKey(uid: string) {
  return `studystreak_v2_categories_${uid}`;
}

function localLogsKey(uid: string) {
  return `studystreak_v2_logs_${uid}`;
}

const LOCAL_STORE_EVENT = "leaflog_local_store_change";

function notifyLocalStoreChange(key: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LOCAL_STORE_EVENT, { detail: { key } }));
  }
}

function mapCategoryDoc(id: string, data: Partial<Category>): Category {
  return {
    id,
    name: data.name || "Activity",
    slug: data.slug || slugify(data.name || "activity"),
    description: data.description || "",
    color: data.color || "#2da44e",
    createdAt: data.createdAt || Date.now(),
  };
}

function mapLogDoc(
  id: string,
  data: Partial<ActivityLog> & { title?: string }
): ActivityLog {
  return {
    id,
    categoryId: data.categoryId || "cat_study",
    categoryName: data.categoryName || "Study",
    text: data.text || data.title || "",
    weight: clampWeight(data.weight),
    date: data.date || "",
    source: data.source === "voice" ? "voice" : "text",
    createdAt: data.createdAt || Date.now(),
  };
}

async function seedDefaultCategoriesFirestore(uid: string): Promise<Category[]> {
  const seeded: Category[] = [];
  const baseTime = Date.now();
  const batch = writeBatch(db);
  for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
    const item = DEFAULT_CATEGORIES[i];
    const id = `cat_${item.slug}`;
    const cat: Category = {
      id,
      ...item,
      createdAt: baseTime + i,
    };
    batch.set(doc(db, "users", uid, "categories", id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      color: cat.color,
      createdAt: cat.createdAt,
    });
    seeded.push(cat);
  }
  await batch.commit();
  return seeded;
}

export function slugify(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "activity"
  );
}

function clampWeight(w: number | undefined): number {
  const n = Math.round(Number(w));
  if (!Number.isFinite(n)) return 5;
  return Math.max(1, Math.min(10, n));
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export async function loadCategories(uid: string): Promise<Category[]> {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "categories");
    const q = query(colRef, orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map((d) => {
        const data = d.data() as Partial<Category>;
        return {
          id: d.id,
          name: data.name || "Activity",
          slug: data.slug || slugify(data.name || "activity"),
          description: data.description || "",
          color: data.color || "#2da44e",
          createdAt: data.createdAt || Date.now(),
        };
      });
    }

    const seeded: Category[] = [];
    const baseTime = Date.now();
    for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
      const item = DEFAULT_CATEGORIES[i];
      const id = `cat_${item.slug}`;
      const cat: Category = {
        id,
        ...item,
        createdAt: baseTime + i,
      };
      await setDoc(doc(db, "users", uid, "categories", id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        color: cat.color,
        createdAt: cat.createdAt,
      });
      seeded.push(cat);
    }
    return seeded;
  }

  try {
    const raw = localStorage.getItem(localCategoriesKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Category[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const baseTime = Date.now();
  const seeded: Category[] = DEFAULT_CATEGORIES.map((item, idx) => ({
    id: `cat_${item.slug}`,
    ...item,
    createdAt: baseTime + idx,
  }));
  localStorage.setItem(localCategoriesKey(uid), JSON.stringify(seeded));
  return seeded;
}

export function subscribeCategories(
  uid: string,
  onData: (categories: Category[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "categories");
    const q = query(colRef, orderBy("createdAt", "asc"));
    let hasAttemptedSeed = false;

    return onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          onData(
            snap.docs.map((d) =>
              mapCategoryDoc(d.id, d.data() as Partial<Category>)
            )
          );
          return;
        }
        if (!snap.metadata.fromCache && !hasAttemptedSeed) {
          hasAttemptedSeed = true;
          void seedDefaultCategoriesFirestore(uid).catch((err) => {
            onError?.(err instanceof Error ? err : new Error(String(err)));
          });
        }
      },
      (err) => onError?.(err)
    );
  }

  const key = localCategoriesKey(uid);
  const emit = () => {
    void loadCategories(uid).then(onData);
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
  window.addEventListener(LOCAL_STORE_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_STORE_EVENT, onLocal);
  };
}

export function subscribeLogs(
  uid: string,
  onData: (logs: ActivityLog[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "logs");
    const q = query(colRef, orderBy("createdAt", "desc"));
    return onSnapshot(
      q,
      (snap) => {
        onData(
          snap.docs.map((d) =>
            mapLogDoc(
              d.id,
              d.data() as Partial<ActivityLog> & { title?: string }
            )
          )
        );
      },
      (err) => onError?.(err)
    );
  }

  const key = localLogsKey(uid);
  const emit = () => {
    void loadLogs(uid).then(onData);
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
  window.addEventListener(LOCAL_STORE_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_STORE_EVENT, onLocal);
  };
}

export async function createCategory(
  uid: string,
  input: {
    name: string;
    description: string;
    color: string;
  }
): Promise<Category> {
  const cleanName = input.name.trim().slice(0, 50);
  const cleanDesc = input.description.trim().slice(0, 180);

  const cat: Category = {
    id: generateId("cat"),
    name: cleanName,
    slug: slugify(cleanName),
    description: cleanDesc,
    color: input.color,
    createdAt: Date.now(),
  };

  if (isFirebaseConfigured) {
    await setDoc(doc(db, "users", uid, "categories", cat.id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      color: cat.color,
      createdAt: cat.createdAt,
    });
  } else {
    const existing = await loadCategories(uid);
    const key = localCategoriesKey(uid);
    localStorage.setItem(key, JSON.stringify([...existing, cat]));
    notifyLocalStoreChange(key);
  }
  return cat;
}

export async function updateCategory(
  uid: string,
  categoryId: string,
  patch: Partial<Pick<Category, "name" | "description" | "color">>
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) {
    cleanPatch.name = patch.name.trim().slice(0, 50);
    cleanPatch.slug = slugify(patch.name);
  }
  if (patch.description !== undefined) {
    cleanPatch.description = patch.description.trim().slice(0, 180);
  }
  if (patch.color !== undefined) {
    cleanPatch.color = patch.color;
  }

  if (isFirebaseConfigured) {
    await updateDoc(doc(db, "users", uid, "categories", categoryId), cleanPatch);
  } else {
    const existing = await loadCategories(uid);
    const updated = existing.map((c) =>
      c.id === categoryId ? { ...c, ...cleanPatch } : c
    );
    const key = localCategoriesKey(uid);
    localStorage.setItem(key, JSON.stringify(updated));
    notifyLocalStoreChange(key);
  }
}

export async function deleteCategory(
  uid: string,
  categoryId: string
): Promise<void> {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, "users", uid, "categories", categoryId));
  } else {
    const existing = await loadCategories(uid);
    const key = localCategoriesKey(uid);
    localStorage.setItem(
      key,
      JSON.stringify(existing.filter((c) => c.id !== categoryId))
    );
    notifyLocalStoreChange(key);
  }
}

export async function loadLogs(uid: string): Promise<ActivityLog[]> {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "logs");
    const q = query(colRef, orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Partial<ActivityLog> & { title?: string };
      return {
        id: d.id,
        categoryId: data.categoryId || "cat_study",
        categoryName: data.categoryName || "Study",
        text: data.text || data.title || "",
        weight: clampWeight(data.weight),
        date: data.date || "",
        source: data.source === "voice" ? "voice" : "text",
        createdAt: data.createdAt || Date.now(),
      };
    });
  }

  try {
    const raw = localStorage.getItem(localLogsKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ActivityLog>[];
      if (Array.isArray(parsed)) {
        return parsed
          .map((l) => ({
            id: l.id || generateId("log"),
            categoryId: l.categoryId || "cat_study",
            categoryName: l.categoryName || "Study",
            text: l.text || "",
            weight: clampWeight(l.weight),
            date: l.date || "",
            source: (l.source === "voice" ? "voice" : "text") as "voice" | "text",
            createdAt: l.createdAt || Date.now(),
          }))
          .sort((a, b) => b.createdAt - a.createdAt);
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export async function createLogsBatch(
  uid: string,
  inputs: Omit<ActivityLog, "id" | "createdAt">[]
): Promise<ActivityLog[]> {
  const baseTime = Date.now();
  const created: ActivityLog[] = inputs.map((input, idx) => ({
    id: generateId("log"),
    categoryId: input.categoryId,
    categoryName: input.categoryName.trim().slice(0, 50),
    text: input.text.trim().slice(0, 300),
    weight: clampWeight(input.weight),
    date: input.date,
    source: input.source,
    createdAt: baseTime + idx,
  }));

  if (isFirebaseConfigured) {
    const batch = writeBatch(db);
    for (const log of created) {
      batch.set(doc(db, "users", uid, "logs", log.id), {
        categoryId: log.categoryId,
        categoryName: log.categoryName,
        text: log.text,
        weight: log.weight,
        date: log.date,
        source: log.source,
        createdAt: log.createdAt,
      });
    }
    await batch.commit();
  } else {
    const existing = await loadLogs(uid);
    const key = localLogsKey(uid);
    localStorage.setItem(
      key,
      JSON.stringify([...created.reverse(), ...existing])
    );
    notifyLocalStoreChange(key);
  }

  return created;
}

export async function updateLog(
  uid: string,
  logId: string,
  patch: Partial<Pick<ActivityLog, "text" | "categoryId" | "categoryName" | "weight">>
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {};
  if (patch.text !== undefined) {
    cleanPatch.text = patch.text.trim().slice(0, 300);
  }
  if (patch.categoryId !== undefined) {
    cleanPatch.categoryId = patch.categoryId;
  }
  if (patch.categoryName !== undefined) {
    cleanPatch.categoryName = patch.categoryName.trim().slice(0, 50);
  }
  if (patch.weight !== undefined) {
    cleanPatch.weight = clampWeight(patch.weight);
  }

  if (isFirebaseConfigured) {
    await updateDoc(doc(db, "users", uid, "logs", logId), cleanPatch);
  } else {
    const existing = await loadLogs(uid);
    const updated = existing.map((l) =>
      l.id === logId ? { ...l, ...cleanPatch } : l
    );
    const key = localLogsKey(uid);
    localStorage.setItem(key, JSON.stringify(updated));
    notifyLocalStoreChange(key);
  }
}

export async function deleteLog(uid: string, logId: string): Promise<void> {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, "users", uid, "logs", logId));
  } else {
    const existing = await loadLogs(uid);
    const key = localLogsKey(uid);
    localStorage.setItem(
      key,
      JSON.stringify(existing.filter((l) => l.id !== logId))
    );
    notifyLocalStoreChange(key);
  }
}
