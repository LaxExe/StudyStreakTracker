import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const MODEL_NAME = "gemini-flash-lite-latest";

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
      { error: "GEMINI_API_KEY is not configured." },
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
        { error: "Provide at least one highlight." },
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
      model: MODEL_NAME,
      generationConfig: {
        responseMimeType: "application/json",
      },
      systemInstruction: `Categorize each highlight into the single best-matching category from the provided list.
Return ONLY valid JSON:
{"items":[{"text":"...","categoryId":"...","categoryName":"..."}]}
Never invent category IDs. Keep each text unchanged.`,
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
    const parsed = JSON.parse(result.response.text()) as {
      items?: CategorizedHighlight[];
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

    return NextResponse.json({ items });
  } catch (err) {
    console.error("AI categorize error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to categorize.",
      },
      { status: 500 }
    );
  }
}
