import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  updateDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  ActivityLog,
  Category,
  DEFAULT_CATEGORIES,
} from "@/types/tracker";

function localCategoriesKey(uid: string) {
  return `studystreak_categories_${uid}`;
}

function localLogsKey(uid: string) {
  return `studystreak_logs_${uid}`;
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
      return snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Category, "id">),
      }));
    }
    // Seed starter categories for new user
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
        color: cat.color,
        keywords: cat.keywords,
        pointsPerHour: cat.pointsPerHour,
        createdAt: cat.createdAt,
      });
      seeded.push(cat);
    }
    return seeded;
  }

  // Local fallback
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

export async function createCategory(
  uid: string,
  input: {
    name: string;
    color: string;
    keywords: string[];
    pointsPerHour: number;
  }
): Promise<Category> {
  const cleanName = input.name.trim().slice(0, 50);
  const cleanKeywords = Array.from(
    new Set(
      [cleanName.toLowerCase(), ...input.keywords.map((k) => k.trim().toLowerCase())]
        .filter(Boolean)
    )
  ).slice(0, 30);

  const cat: Category = {
    id: generateId("cat"),
    name: cleanName,
    slug: slugify(cleanName),
    color: input.color,
    keywords: cleanKeywords,
    pointsPerHour: Math.max(0.1, Math.min(100, Number(input.pointsPerHour) || 1)),
    createdAt: Date.now(),
  };

  if (isFirebaseConfigured) {
    await setDoc(doc(db, "users", uid, "categories", cat.id), {
      name: cat.name,
      slug: cat.slug,
      color: cat.color,
      keywords: cat.keywords,
      pointsPerHour: cat.pointsPerHour,
      createdAt: cat.createdAt,
    });
  } else {
    const existing = await loadCategories(uid);
    localStorage.setItem(
      localCategoriesKey(uid),
      JSON.stringify([...existing, cat])
    );
  }
  return cat;
}

export async function updateCategory(
  uid: string,
  categoryId: string,
  patch: Partial<Pick<Category, "name" | "color" | "keywords" | "pointsPerHour">>
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) {
    cleanPatch.name = patch.name.trim().slice(0, 50);
    cleanPatch.slug = slugify(patch.name);
  }
  if (patch.color !== undefined) cleanPatch.color = patch.color;
  if (patch.keywords !== undefined) {
    cleanPatch.keywords = Array.from(
      new Set(patch.keywords.map((k) => k.trim().toLowerCase()).filter(Boolean))
    ).slice(0, 30);
  }
  if (patch.pointsPerHour !== undefined) {
    cleanPatch.pointsPerHour = Math.max(
      0.1,
      Math.min(100, Number(patch.pointsPerHour) || 1)
    );
  }

  if (isFirebaseConfigured) {
    await updateDoc(doc(db, "users", uid, "categories", categoryId), cleanPatch);
  } else {
    const existing = await loadCategories(uid);
    const updated = existing.map((c) =>
      c.id === categoryId ? { ...c, ...cleanPatch } : c
    );
    localStorage.setItem(localCategoriesKey(uid), JSON.stringify(updated));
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
    localStorage.setItem(
      localCategoriesKey(uid),
      JSON.stringify(existing.filter((c) => c.id !== categoryId))
    );
  }
}

export async function loadLogs(uid: string): Promise<ActivityLog[]> {
  if (isFirebaseConfigured) {
    const colRef = collection(db, "users", uid, "logs");
    const q = query(colRef, orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ActivityLog, "id">),
    }));
  }

  try {
    const raw = localStorage.getItem(localLogsKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as ActivityLog[];
      if (Array.isArray(parsed)) {
        return parsed.sort((a, b) => b.createdAt - a.createdAt);
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export async function createLog(
  uid: string,
  input: Omit<ActivityLog, "id" | "createdAt">
): Promise<ActivityLog> {
  const durationHours = Math.max(
    0.05,
    Math.min(24, Math.round(input.durationHours * 100) / 100)
  );
  const points = Math.max(
    0.05,
    Math.min(2400, Math.round(input.points * 100) / 100)
  );

  const log: ActivityLog = {
    id: generateId("log"),
    categoryId: input.categoryId,
    categoryName: input.categoryName.trim().slice(0, 50),
    title: input.title.trim().slice(0, 140),
    rawTranscript: input.rawTranscript.trim().slice(0, 500),
    durationHours,
    points,
    date: input.date,
    source: input.source,
    createdAt: Date.now(),
  };

  if (isFirebaseConfigured) {
    await setDoc(doc(db, "users", uid, "logs", log.id), {
      categoryId: log.categoryId,
      categoryName: log.categoryName,
      title: log.title,
      rawTranscript: log.rawTranscript,
      durationHours: log.durationHours,
      points: log.points,
      date: log.date,
      source: log.source,
      createdAt: log.createdAt,
    });
  } else {
    const existing = await loadLogs(uid);
    localStorage.setItem(localLogsKey(uid), JSON.stringify([log, ...existing]));
  }
  return log;
}

export async function deleteLog(uid: string, logId: string): Promise<void> {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, "users", uid, "logs", logId));
  } else {
    const existing = await loadLogs(uid);
    localStorage.setItem(
      localLogsKey(uid),
      JSON.stringify(existing.filter((l) => l.id !== logId))
    );
  }
}
