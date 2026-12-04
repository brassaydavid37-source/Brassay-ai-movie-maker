import OpenAI from "openai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IDEA_LENGTH = 8000;

const client = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured on the server.");
  return new OpenAI({ apiKey });
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const idea = String(body.idea ?? body.prompt ?? "").trim();
    const genre = String(body.genre ?? "Adventure").slice(0, 60);
    const duration = String(body.duration ?? "30 minutes").slice(0, 40);
    const mode = body.mode === "characters" ? "characters" : "movie";

    if (idea.length < 10) {
      return NextResponse.json({ error: "Enter a movie idea with at least 10 characters." }, { status: 400 });
    }
    if (idea.length > MAX_IDEA_LENGTH) {
      return NextResponse.json({ error: "Please keep your movie idea under 8,000 characters." }, { status: 413 });
    }

    const instructions = mode === "characters"
      ? "You are the character-design department for BRASSAY STUDIOS. Create a coherent cast for the user's film. Return JSON only with title, logline, and characters: an array of 4 to 6 objects. Each object must have name, role, description, appearance, personality, and prompt. Prompts must be detailed original visual prompts suitable for an image-generation tool. Do not claim to generate images."
      : "You are the screenwriter and storyboard department for BRASSAY STUDIOS. Return JSON only with title, logline, synopsis, and scenes: exactly six objects. Each scene must have title, description, dialogue, and visual_prompt. Create a coherent cinematic progression with clear visual continuity. Prompts are for external video-generation tools; do not claim to render video.";

    const response = await client().responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.2-sol",
      instructions,
      input: `Genre: ${genre}\nTarget length: ${duration}\nProject idea: ${idea}\nMake the output practical for an independent creator working on a mobile phone.`,
      text: { format: { type: "json_object" } },
      max_output_tokens: 7000,
    });

    const output = response.output_text;
    if (!output) {
      return NextResponse.json({ error: "The AI returned an empty result. Please try again." }, { status: 502 });
    }

    let result: Record<string, unknown>;
    try {
      result = JSON.parse(output);
    } catch {
      return NextResponse.json({ error: "The AI response could not be read. Please try again." }, { status: 502 });
    }

    if (typeof result.title !== "string") {
      return NextResponse.json({ error: "The generated project is incomplete. Please try again." }, { status: 502 });
    }

    if (mode === "characters" && !Array.isArray(result.characters)) {
      return NextResponse.json({ error: "Character designs were missing from the response." }, { status: 502 });
    }
    if (mode === "movie" && !Array.isArray(result.scenes)) {
      return NextResponse.json({ error: "Storyboard scenes were missing from the response." }, { status: 502 });
    }

    return NextResponse.json({ ...result, genre, duration, mode });
  } catch (error) {
    console.error("Movie generation error:", error);
    const message = error instanceof Error ? error.message : "Movie generation failed.";
    const status = message.includes("not configured") ? 503 : 500;
    return NextResponse.json({ error: status === 503 ? message : "Movie generation failed. Check your API configuration and try again." }, { status });
  }
}
