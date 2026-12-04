import OpenAI from "openai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { prompt } = await request.json();
    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json({ error: "Please enter a message." }, { status: 400 });
    }
    if (prompt.length > 8000) {
      return NextResponse.json({ error: "Please keep your message under 8,000 characters." }, { status: 413 });
    }
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "OPENAI_API_KEY is not configured on the server." }, { status: 503 });
    }

    const openai = new OpenAI({ apiKey });
    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.2-sol",
      instructions: "You are the production assistant for BRASSAY STUDIOS. Help the creator develop original screenplays, anime character concepts, scene breakdowns, dialogue, shot lists, schedules, and prompts for external image or video tools. Be practical, clear, and honest: never claim to have rendered media or performed actions that were not actually completed.",
      input: prompt.trim(),
      max_output_tokens: 2500,
    });

    return NextResponse.json({ success: true, result: response.output_text });
  } catch (error) {
    console.error("GPT assistant error:", error);
    return NextResponse.json({ error: "The GPT assistant could not complete that request. Please try again." }, { status: 500 });
  }
}
