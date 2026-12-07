import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

function getConfig() {
  const baseUrl = process.env.BRASSAY_COMFYUI_URL?.replace(/\/$/, "");
  const workflowText = process.env.BRASSAY_COMFYUI_WORKFLOW;
  if (!baseUrl || !workflowText) {
    throw new Error("BRASSAY's private video engine is not configured yet. The GPU server URL and workflow must be added by the project owner.");
  }
  let workflow: Record<string, unknown>;
  try {
    workflow = JSON.parse(workflowText);
  } catch {
    throw new Error("The BRASSAY video workflow setting is not valid JSON.");
  }
  return { baseUrl, workflow };
}

function replaceTokens(value: unknown, prompt: string, negativePrompt: string): unknown {
  if (typeof value === "string") {
    return value.replaceAll("{{PROMPT}}", prompt).replaceAll("{{NEGATIVE_PROMPT}}", negativePrompt).replaceAll("{{SEED}}", String(Math.floor(Math.random() * 2_000_000_000)));
  }
  if (Array.isArray(value)) return value.map(item => replaceTokens(item, prompt, negativePrompt));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceTokens(item, prompt, negativePrompt)]));
  }
  return value;
}

function headers() {
  const token = process.env.BRASSAY_COMFYUI_TOKEN;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 5000) {
      return NextResponse.json({ error: "Enter a scene prompt of up to 5,000 characters." }, { status: 400 });
    }
    const { baseUrl, workflow } = getConfig();
    const graph = replaceTokens(workflow, prompt, "blurry, distorted, flicker, watermark, text");
    const response = await fetch(`${baseUrl}/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers() },
      body: JSON.stringify({ prompt: graph }),
      signal: AbortSignal.timeout(25_000),
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.prompt_id) {
      return NextResponse.json({ error: data.error?.message || data.error || "The BRASSAY GPU engine could not accept this scene." }, { status: 502 });
    }
    return NextResponse.json({ jobId: data.prompt_id, status: "queued", engine: "BRASSAY private video engine" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Video generation could not be started.";
    const status = message.includes("not configured") || message.includes("not valid JSON") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function GET(request: NextRequest) {
  const jobId = request.nextUrl.searchParams.get("jobId");
  if (!jobId || !/^[a-f0-9-]{8,80}$/i.test(jobId)) {
    return NextResponse.json({ error: "A valid video job ID is required." }, { status: 400 });
  }
  try {
    const { baseUrl } = getConfig();
    const response = await fetch(`${baseUrl}/history/${encodeURIComponent(jobId)}`, {
      headers: headers(), signal: AbortSignal.timeout(15_000), cache: "no-store"
    });
    if (!response.ok) return NextResponse.json({ error: "Could not check the video render yet." }, { status: 502 });
    const history = await response.json();
    const entry = history[jobId];
    if (!entry) return NextResponse.json({ jobId, status: "processing", videos: [] });
    const outputs = entry.outputs || {};
    const videos: Array<{ filename: string; subfolder: string; type: string; url: string }> = [];
    for (const output of Object.values(outputs) as Array<Record<string, unknown>>) {
      for (const key of ["videos", "gifs", "images"]) {
        const files = output[key];
        if (Array.isArray(files)) {
          for (const file of files as Array<Record<string, unknown>>) {
            if (typeof file.filename === "string") {
              const params = new URLSearchParams({ filename: file.filename, subfolder: String(file.subfolder || ""), type: String(file.type || "output") });
              videos.push({ filename: file.filename, subfolder: String(file.subfolder || ""), type: String(file.type || "output"), url: `${baseUrl}/view?${params.toString()}` });
            }
          }
        }
      }
    }
    return NextResponse.json({ jobId, status: videos.length ? "completed" : "completed_without_video", videos });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not check render status." }, { status: 503 });
  }
}
