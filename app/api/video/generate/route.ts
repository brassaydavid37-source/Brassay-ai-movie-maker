import { NextResponse } from "next/server";

async function verifyStudioOwner(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const ownerEmail = process.env.BRASSAY_OWNER_EMAIL?.trim().toLowerCase();
  if (!token || !url || !key || !ownerEmail) return false;
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${token}` },
    cache: "no-store"
  });
  if (!response.ok) return false;
  const user = await response.json();
  return Boolean(user.id && String(user.email || "").trim().toLowerCase() === ownerEmail);
}

export async function POST(request: Request) {
  try {
    if (!(await verifyStudioOwner(request))) {
      return NextResponse.json({ error: "Studio owner sign-in is required to generate video." }, { status: 403 });
    }
    const apiKey = process.env.RUNPOD_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "RunPod is not connected yet. Add RUNPOD_API_KEY in Vercel Environment Variables, then redeploy." }, { status: 503 });
    }
    const body = await request.json();
    const prompt = String(body.prompt || "").trim();
    if (prompt.length < 10 || prompt.length > 5000) {
      return NextResponse.json({ error: "Enter a scene prompt between 10 and 5,000 characters." }, { status: 400 });
    }
    const response = await fetch("https://api.runpod.ai/v2/wan-2-6-t2v/runsync", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ input: { prompt } }),
      cache: "no-store"
    });
    const result = await response.json();
    if (!response.ok) {
      const message = result.error || result.message || "RunPod rejected the video request.";
      return NextResponse.json({ error: String(message) }, { status: response.status });
    }
    if (result.status && result.status !== "COMPLETED") {
      return NextResponse.json({ error: result.error || `RunPod job status: ${result.status}. Please try again.` }, { status: 502 });
    }
    const output = result.output || {};
    const videoUrl = output.video_url || output.videoUrl || output.url || (typeof output.video === "string" ? output.video : output.video?.url);
    if (typeof videoUrl !== "string" || !/^https:\/\//i.test(videoUrl)) {
      return NextResponse.json({ error: "RunPod responded, but did not return a recognised HTTPS video URL." }, { status: 502 });
    }
    return NextResponse.json({ videoUrl });
  } catch (error) {
    console.error("WAN 2.6 video generation error:", error);
    return NextResponse.json({ error: "Video generation failed. Check your RunPod API key and account balance, then try again." }, { status: 500 });
  }
}
