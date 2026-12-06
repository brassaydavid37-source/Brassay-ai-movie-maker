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
    const delivery = String(body.delivery || "natural");
    if (!text) return NextResponse.json({ error: "Enter dialogue or narration first." }, { status: 400 });
    if (text.length > 4000) return NextResponse.json({ error: "Keep each voice recording under 4,000 characters." }, { status: 400 });

    const allowedVoices = ["alloy", "ash", "ballad", "coral", "echo", "fable", "onyx", "nova", "sage", "shimmer"];
    if (!allowedVoices.includes(voice)) return NextResponse.json({ error: "Choose a supported voice." }, { status: 400 });

    const deliveryInstructions: Record<string, string> = {
      natural: "Speak naturally and conversationally, with human-like pacing, subtle breaths, clear pronunciation, and varied intonation. Avoid a flat or robotic delivery.",
      emotional: "Deliver the lines with believable emotional nuance. Let the emotion build naturally, vary pace and pitch, and use brief thoughtful pauses. Avoid exaggerated or artificial acting.",
      excited: "Sound genuinely excited and energetic, with lively but natural pacing and expressive intonation. Keep the performance believable.",
      sad: "Use a gentle, subdued and emotionally sincere delivery, with natural pauses and restrained emotion. Do not sound theatrical or robotic.",
      angry: "Deliver with controlled frustration and intensity, natural emphasis and firm pacing. Avoid shouting unless the words clearly call for it.",
      whisper: "Speak softly and intimately, as a natural close whisper, with clear words and gentle pacing."
    };
    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-4o-mini-tts", voice, input: text, instructions: deliveryInstructions[delivery] || deliveryInstructions.natural, response_format: "mp3" })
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
