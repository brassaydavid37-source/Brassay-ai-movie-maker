import OpenAI from "openai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { prompt } = await request.json();

    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        { error: "Please enter a movie prompt." },
        { status: 400 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is not configured in the Vercel environment." },
        { status: 503 }
      );
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.responses.create({
      // Keep this on a generally available model; do not use an unrecognized model alias.
      model: "gpt-4.1-mini",
      instructions:
        "You are the AI movie-making assistant for BRASSAY STUDIOS. Help create movie stories, screenplays, anime characters, scenes, dialogue and video-generation prompts.",
      input: prompt,
    });

    return NextResponse.json({ success: true, result: response.output_text });
  } catch (error) {
    console.error("OpenAI error:", error);
    return NextResponse.json(
      { error: "GPT connection failed. Check the OpenAI API key, project access and billing, then try again." },
      { status: 502 }
    );
  }
}
