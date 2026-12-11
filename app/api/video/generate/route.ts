import { NextResponse } from "next/server";
import { planBrassayShots } from "@/app/lib/brassay-video-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SceneInput = {
  title?: string;
  description?: string;
  prompt?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

/**
 * BRASSAY's no-paid-provider video preparation endpoint.
 *
 * This endpoint creates a validated, deterministic shot plan for the browser
 * renderer. It does not claim to run a neural text-to-video model or render
 * photorealistic footage on the Vercel server.
 */
export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a valid JSON request body." }, { status: 400 });
  }

  if (!isRecord(body)) {
    return NextResponse.json({ error: "The request body must be a JSON object." }, { status: 400 });
  }

  const prompt = cleanText(body.prompt ?? body.idea, 4000);
  const title = cleanText(body.title, 120) || "BRASSAY Movie";

  if (!prompt) {
    return NextResponse.json({ error: "Add a movie prompt before creating a shot plan." }, { status: 400 });
  }

  let scenes: SceneInput[] | undefined;
  if (body.scenes !== undefined) {
    if (!Array.isArray(body.scenes) || body.scenes.length > 12) {
      return NextResponse.json({ error: "Scenes must be an array containing no more than 12 scenes." }, { status: 400 });
    }

    if (!body.scenes.every(isRecord)) {
      return NextResponse.json({ error: "Every scene must be a JSON object." }, { status: 400 });
    }

    scenes = body.scenes.map((scene) => ({
      title: cleanText(scene.title, 100),
      description: cleanText(scene.description, 1200),
      prompt: cleanText(scene.prompt, 1200),
    }));
  }

  const requestedDuration = Number(body.shotDurationSeconds);
  const defaultDurationSeconds = Number.isFinite(requestedDuration)
    ? Math.max(2, Math.min(15, requestedDuration))
    : 5;

  const shots = planBrassayShots({
    prompt,
    scenes,
    defaultDurationSeconds,
  });

  return NextResponse.json(
    {
      ok: true,
      engine: "BRASSAY local-first video planner",
      mode: "no-paid-provider",
      title,
      shotCount: shots.length,
      totalPlannedSeconds: shots.reduce((total, shot) => total + shot.durationSeconds, 0),
      rendering: "browser-local-animatic",
      neuralVideoModel: "not-built",
      shots,
      message: "Shot plan ready. The browser renderer can use these instructions to create a procedural 2D animatic. Photorealistic neural video generation is not included.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
