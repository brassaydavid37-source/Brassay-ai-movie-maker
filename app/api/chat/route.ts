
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

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const response = await openai.responses.create({
      model: "gpt-6.2-sol",
      instructions:
        "You are the AI movie-making assistant for BRASSAY STUDIOS. Help create movie stories, screenplays, anime characters, scenes, dialogue and video-generation prompts.",
      input: prompt,
    });

    return NextResponse.json({
      success: true,
      result: response.output_text,
    });
  } catch (error) {
    console.error("OpenAI error:", error);

    return NextResponse.json(
      { error: "GPT connection failed. Please try again." },
      { status: 500 }
    );
  }
}
