import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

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
      {
        error:
          "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to your environment variables to enable AI voice logging.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio");
    const categoriesRaw = formData.get("categories");

    if (!(audioFile instanceof Blob) || audioFile.size === 0) {
      return NextResponse.json(
        { error: "No audio recording received." },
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
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
      },
      systemInstruction: `You transcribe a user's voice recording about meaningful things they did today and categorize each item into their existing categories.
Rules:
1. Listen to the audio and extract 1 to 7 distinct, concise, meaningful highlight statements (written cleanly in first-person or concise past tense, e.g., "Studied linear algebra for 3 hours", "Went to the gym for an upper-body workout").
2. Assign each highlight to the single best-matching categoryId from the provided categories list. Never invent new category IDs.
3. Return ONLY valid JSON matching:
{
  "transcript": "full verbatim transcript",
  "items": [
    { "text": "clean highlight statement", "categoryId": "matching category id", "categoryName": "matching category name" }
  ]
}`,
    });

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType,
          data: base64Audio,
        },
      },
      {
        text: `User's categories:\n${JSON.stringify(
          categories.map((c) => ({
            id: c.id,
            name: c.name,
            description: c.description || "",
          }))
        )}\nTranscribe this audio, split it into meaningful daily highlights, and assign the best category to each.`,
      },
    ]);

    const raw = result.response.text();
    const parsed = JSON.parse(raw) as {
      transcript?: string;
      items?: VoiceHighlightItem[];
    };

    const validMap = new Map(categories.map((c) => [c.id, c]));
    const fallback = categories[0];

    const items: VoiceHighlightItem[] = (parsed.items || [])
      .filter((item) => item?.text?.trim())
      .slice(0, 7)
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

    return NextResponse.json({
      transcript: parsed.transcript?.trim() || "",
      items,
    });
  } catch (err) {
    console.error("AI voice error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to process voice recording with AI.",
      },
      { status: 500 }
    );
  }
}
