import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "OPENAI_API_KEY is not configured on Vercel." }, { status: 500 });
    }

    const body = await request.json();
    const text = String(body.text || "").trim();
    const voice = String(body.voice || "alloy");
    if (!text) return NextResponse.json({ error: "Enter dialogue or narration first." }, { status: 400 });
    if (text.length > 4000) return NextResponse.json({ error: "Keep each voice recording under 4,000 characters." }, { status: 400 });

    const allowedVoices = ["alloy", "ash", "ballad", "coral", "echo", "fable", "onyx", "nova", "sage", "shimmer"];
    if (!allowedVoices.includes(voice)) return NextResponse.json({ error: "Choose a supported voice." }, { status: 400 });

    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-4o-mini-tts", voice, input: text, response_format: "mp3" })
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      return NextResponse.json({ error: err.error?.message || "Voice generation failed." }, { status: response.status });
    }
    const audio = await response.arrayBuffer();
    return new Response(audio, { headers: { "Content-Type": "audio/mpeg", "Content-Disposition": 'inline; filename="brassay-voice.mp3"', "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not generate voice. Please try again." }, { status: 500 });
  }
}
