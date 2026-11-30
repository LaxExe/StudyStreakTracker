import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const MODEL_NAME = "gemini-flash-lite-latest";

interface CategoryInput {
  id: string;
  name: string;
  description?: string;
}

interface VoiceHighlightItem {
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
    const formData = await req.formData();
    const audioFile = formData.get("audio");
    const categoriesRaw = formData.get("categories");

    if (!(audioFile instanceof Blob) || audioFile.size === 0) {
      return NextResponse.json(
        { error: "No audio received." },
        { status: 400 }
      );
    }

    const categories: CategoryInput[] = categoriesRaw
      ? JSON.parse(String(categoriesRaw))
      : [];

    if (categories.length === 0) {
      return NextResponse.json(
        { error: "At least one category is required." },
        { status: 400 }
      );
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = audioFile.type || "audio/webm";

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: {
        responseMimeType: "application/json",
      },
      systemInstruction: `Transcribe the user's audio into 1 to 5 concise highlight items and assign each to the single best-matching categoryId from the provided list.
Return ONLY valid JSON:
{"items":[{"text":"...","categoryId":"...","categoryName":"..."}]}
Never invent category IDs.`,
    });

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType,
          data: base64Audio,
        },
      },
      {
        text: `Categories: ${JSON.stringify(
          categories.map((c) => ({
            id: c.id,
            name: c.name,
            description: c.description || "",
          }))
        )}`,
      },
    ]);

    const parsed = JSON.parse(result.response.text()) as {
      items?: VoiceHighlightItem[];
    };

    const validMap = new Map(categories.map((c) => [c.id, c]));
    const fallback = categories[0];

    const items: VoiceHighlightItem[] = (parsed.items || [])
      .filter((item) => item?.text?.trim())
      .slice(0, 5)
      .map((item) => {
        const matched =
          (item.categoryId && validMap.get(item.categoryId)) ||
          categories.find(
            (c) =>
              c.name.toLowerCase() === item.categoryName?.trim().toLowerCase()
          ) ||
          fallback;
        return {
          text: item.text.trim(),
          categoryId: matched.id,
          categoryName: matched.name,
        };
      });

    return NextResponse.json({ items });
  } catch (err) {
    console.error("AI voice error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to process voice.",
      },
      { status: 500 }
    );
  }
}
