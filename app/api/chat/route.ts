import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { prompt } = await request.json();
    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json({ error: "Please enter a movie prompt." }, { status: 400 });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        error: "Free AI is not connected yet. Add GROQ_API_KEY in Vercel Project Settings → Environment Variables, then redeploy."
      }, { status: 503 });
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [
          {
            role: "system",
            content: "You are the AI movie-making assistant for BRASSAY STUDIOS. Help create movie stories, screenplays, anime characters, scenes, dialogue and video-generation prompts."
          },
          { role: "user", content: prompt }
        ],
        temperature: 0.7
      })
    });
    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || "Free AI provider request failed." }, { status: response.status });
    }
    return NextResponse.json({ success: true, result: data.choices?.[0]?.message?.content || "" });
  } catch (error) {
    console.error("Free AI error:", error);
    return NextResponse.json({ error: "AI connection failed. Please try again." }, { status: 500 });
  }
}
