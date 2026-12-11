import { NextResponse } from "next/server";

export const runtime = "nodejs";

function clean(value: unknown, max = 4000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/**
 * Local planning fallback. This deliberately uses no hosted model or API key.
 * It is a structured writing aid, not an AI inference engine.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const prompt = clean(body?.prompt);

    if (!prompt) {
      return NextResponse.json({ error: "Please enter a movie prompt." }, { status: 400 });
    }

    const topic = prompt.replace(/\s+/g, " ").slice(0, 220);
    const result = [
      "BRASSAY STUDIOS — LOCAL STORY DEVELOPMENT",
      "",
      "Your request",
      topic,
      "",
      "Development structure",
      "1. Opening: introduce the main character, setting, and the first visual clue.",
      "2. Inciting event: create a specific event that disrupts the character's normal life.",
      "3. Goal: give the character a clear objective and a meaningful reason to pursue it.",
      "4. Escalation: add three obstacles that test different skills, relationships, or beliefs.",
      "5. Turning point: reveal information that changes the character's understanding of the conflict.",
      "6. Climax: make the character take an irreversible action to resolve the central conflict.",
      "7. Resolution: show the consequence and a final image that reflects what has changed.",
      "",
      "Production checklist",
      "- Keep character names, costume details, and visual traits consistent between scenes.",
      "- Give each scene one clear action, location, emotional beat, and camera idea.",
      "- Record dialogue and sound separately; the built-in BRASSAY voice engine is not available yet.",
      "- Use the storyboard and local animatic renderer for a short preview. This does not create photorealistic AI footage.",
      "",
      "Mode: BRASSAY built-in templates. No external AI provider or paid inference API was called."
    ].join("\n");

    return NextResponse.json({
      success: true,
      result,
      generationMode: "built-in-template",
      notice: "This is a local structured planning aid, not a generative AI model."
    });
  } catch {
    return NextResponse.json({ error: "Could not process the movie request. Please try again." }, { status: 500 });
  }
}
