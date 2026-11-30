import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

interface CategoryInput {
  id: string;
  name: string;
  description?: string;
}

interface CategorizedHighlight {
  text: string;
  categoryId: string;
  categoryName: string;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to your environment variables to enable AI categorization.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      highlights?: string[];
      categories?: CategoryInput[];
    };

    const highlights = (body.highlights || [])
      .map((h) => String(h).trim())
      .filter(Boolean)
      .slice(0, 10);

    const categories = (body.categories || []).filter((c) => c?.id && c?.name);

    if (highlights.length === 0) {
      return NextResponse.json(
        { error: "Provide at least one highlight to categorize." },
        { status: 400 }
      );
    }

    if (categories.length === 0) {
      return NextResponse.json(
        { error: "At least one category is required." },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
      },
      systemInstruction: `You categorize a user's daily meaningful highlights into their exact existing categories.
Rules:
1. Return ONLY valid JSON matching:
{
  "items": [
    { "text": "exact highlight text", "categoryId": "matching category id", "categoryName": "matching category name" }
  ],
  "encouragement": "short motivating 1-sentence streak message (max 14 words, direct and warm, no emojis)"
}
2. Every highlight MUST be assigned to the single best-matching categoryId from the provided categories list. Never invent new category IDs.
3. Preserve the user's highlight text cleanly without altering their meaning.`,
    });

    const prompt = JSON.stringify({
      highlights,
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description || "",
      })),
    });

    const result = await model.generateContent(prompt);
    const raw = result.response.text();
    const parsed = JSON.parse(raw) as {
      items?: CategorizedHighlight[];
      encouragement?: string;
    };

    const validMap = new Map(categories.map((c) => [c.id, c]));
    const fallback = categories[0];

    const items: CategorizedHighlight[] = highlights.map((text, idx) => {
      const candidate = parsed.items?.[idx];
      const matched =
        (candidate?.categoryId && validMap.get(candidate.categoryId)) ||
        categories.find(
          (c) =>
            c.name.toLowerCase() ===
            candidate?.categoryName?.trim().toLowerCase()
        ) ||
        fallback;
      return {
        text: candidate?.text?.trim() || text,
        categoryId: matched.id,
        categoryName: matched.name,
      };
    });

    return NextResponse.json({
      items,
      encouragement:
        parsed.encouragement?.trim() || "Solid day logged. Keep the streak alive.",
    });
  } catch (err) {
    console.error("AI categorize error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to categorize highlights with AI.",
      },
      { status: 500 }
    );
  }
}
