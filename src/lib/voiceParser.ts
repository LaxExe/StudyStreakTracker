import { Category, ParsedLogDraft } from "@/types/tracker";

const WORD_NUMBERS: Record<string, number> = {
  zero: 0,
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  "forty-five": 45,
  fortyfive: 45,
  fifty: 50,
  sixty: 60,
  ninety: 90,
  half: 0.5,
  quarter: 0.25,
};

export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseNumberToken(token: string): number | null {
  const clean = token.trim().toLowerCase();
  if (!clean) return null;
  if (WORD_NUMBERS[clean] !== undefined) return WORD_NUMBERS[clean];
  const parsed = Number.parseFloat(clean);
  return Number.isFinite(parsed) ? parsed : null;
}

export function extractDurationHours(text: string): {
  hours: number;
  matchedText: string;
} {
  const lower = text.toLowerCase();

  // "an hour and a half" / "one hour and a half" / "2 hours and a half"
  const hourAndHalf = lower.match(
    /\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s*(?:hours?|hrs?|h)\s*(?:and\s+)?(?:a\s+)?half\b/
  );
  if (hourAndHalf) {
    const base = parseNumberToken(hourAndHalf[1]) ?? 1;
    return { hours: base + 0.5, matchedText: hourAndHalf[0] };
  }

  // "half an hour" / "half hour"
  const halfHour = lower.match(/\bhalf\s+(?:an?\s+)?(?:hour|hr)\b/);
  if (halfHour) {
    return { hours: 0.5, matchedText: halfHour[0] };
  }

  // Combined "2 hours 30 minutes" / "1 hr and 45 mins"
  const combined = lower.match(
    /\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\s*(?:and\s+)?(\d+|fifteen|twenty|thirty|forty(?:-?five)?|fifty)\s*(?:minutes?|mins?|m)\b/
  );
  if (combined) {
    const h = parseNumberToken(combined[1]) ?? 0;
    const m = parseNumberToken(combined[2]) ?? 0;
    return {
      hours: Math.round((h + m / 60) * 100) / 100,
      matchedText: combined[0],
    };
  }

  // Hours only: "three hours", "2.5 hrs", "2h"
  const hoursOnly = lower.match(
    /\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/
  );
  if (hoursOnly) {
    const h = parseNumberToken(hoursOnly[1]) ?? 1;
    return { hours: Math.max(0.1, Math.min(24, h)), matchedText: hoursOnly[0] };
  }

  // Minutes only: "90 minutes", "45 mins", "thirty minutes"
  const minsOnly = lower.match(
    /\b(\d+|fifteen|twenty|thirty|forty(?:-?five)?|fifty|sixty|ninety)\s*(?:minutes?|mins?|m)\b/
  );
  if (minsOnly) {
    const m = parseNumberToken(minsOnly[1]) ?? 30;
    const h = Math.round((m / 60) * 100) / 100;
    return { hours: Math.max(0.05, Math.min(24, h)), matchedText: minsOnly[0] };
  }

  // Default 1 hour if no duration was spoken
  return { hours: 1, matchedText: "" };
}

function extractDate(text: string): string {
  const lower = text.toLowerCase();
  const now = new Date();

  if (/\byesterday\b/.test(lower)) {
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    return toLocalDateString(d);
  }

  const daysAgo = lower.match(/\b(\d+|two|three|four|five|six|seven)\s+days?\s+ago\b/);
  if (daysAgo) {
    const n = parseNumberToken(daysAgo[1]) ?? 1;
    const d = new Date(now);
    d.setDate(d.getDate() - Math.min(30, Math.round(n)));
    return toLocalDateString(d);
  }

  return toLocalDateString(now);
}

function cleanTitle(raw: string, durationMatch: string, categoryName: string): string {
  let text = raw.trim();

  if (durationMatch) {
    const escaped = durationMatch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    text = text.replace(new RegExp(escaped, "i"), " ");
  }

  // Strip common conversational lead-ins and filler phrases
  text = text
    .replace(/\b(today|yesterday|this morning|this afternoon|tonight|just now)\b/gi, " ")
    .replace(/^(i\s+)?(just\s+)?(did|spent|finished|completed|logged|went\s+to\s+(?:the\s+)?|worked\s+on\s+(?:the\s+)?|studied\s+|practiced\s+|had\s+(?:a\s+)?)/i, "")
    .replace(/\b(for|of|on|at|in|the|a|an)\b\s*$/gi, "")
    .replace(/^\s*(for|of|on|at|in|the|a|an)\b\s*/gi, "")
    .replace(/\s+/g, " ")
    .replace(/^[,.\-:\s]+|[,.\-:\s]+$/g, "")
    .trim();

  if (!text || text.length < 2) {
    return categoryName;
  }

  // Capitalize first letter cleanly
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function parseVoiceLog(
  transcript: string,
  categories: Category[]
): ParsedLogDraft {
  const raw = transcript.trim();
  const lower = raw.toLowerCase();

  const { hours, matchedText } = extractDurationHours(raw);
  const date = extractDate(raw);

  // Score each category by exact name match, keyword match, and token overlap
  let bestCategory = categories[0];
  let bestScore = -1;
  let bestKeyword: string | undefined;

  for (const cat of categories) {
    let score = 0;
    let hitKeyword: string | undefined;

    const catNameLower = cat.name.toLowerCase();
    const nameRegex = new RegExp(
      `\\b${catNameLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
      "i"
    );
    if (nameRegex.test(lower)) {
      score += 100;
      hitKeyword = cat.name;
    }

    for (const kw of cat.keywords) {
      const k = kw.trim().toLowerCase();
      if (!k) continue;
      const kwRegex = new RegExp(
        `\\b${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
        "i"
      );
      if (kwRegex.test(lower)) {
        // Multi-word keyword matches score higher (e.g. "linear algebra")
        const weight = k.includes(" ") ? 60 : 35;
        if (weight > score || !hitKeyword) {
          hitKeyword = kw;
        }
        score += weight;
      } else if (k.length >= 4 && lower.includes(k)) {
        score += 15;
        if (!hitKeyword) hitKeyword = kw;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
      bestKeyword = hitKeyword;
    }
  }

  const fallbackCat: Category = bestCategory || {
    id: "cat_study",
    name: "Study",
    slug: "study",
    color: "#2da44e",
    keywords: [],
    pointsPerHour: 1,
    createdAt: Date.now(),
  };

  const confidence: "high" | "medium" | "low" =
    bestScore >= 60 ? "high" : bestScore >= 20 ? "medium" : "low";

  const title = cleanTitle(raw, matchedText, fallbackCat.name);
  const points =
    Math.round(hours * (fallbackCat.pointsPerHour || 1) * 100) / 100;

  return {
    categoryId: fallbackCat.id,
    categoryName: fallbackCat.name,
    title,
    rawTranscript: raw,
    durationHours: hours,
    points,
    date,
    confidence,
    matchedKeyword: bestKeyword,
  };
}
