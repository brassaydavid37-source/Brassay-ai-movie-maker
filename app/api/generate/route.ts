import { NextResponse } from "next/server";

type Scene = { title: string; description: string; prompt: string };
type Character = { name: string; description: string; prompt: string };

async function verifyStudioOwner(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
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
    // The owner bypass is checked on the server. Never trust a client-side owner flag.
    const isOwner = await verifyStudioOwner(request);
    if (!isOwner) {
      return NextResponse.json(
        { error: "Studio owner sign-in is required. Customer credit billing is not yet connected." },
        { status: 403 }
      );
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        error: "Free AI is not connected yet. Add GROQ_API_KEY in Vercel Project Settings → Environment Variables, then redeploy."
      }, { status: 503 });
    }

    const body = await request.json();
    const idea = String(body.idea || body.prompt || "").trim();
    const genre = String(body.genre || "Adventure").trim();
    const style = body.style === "anime" ? "anime" : "hollywood";
    const styleName = style === "anime" ? "professional Japanese 2D anime" : "Hollywood live-action realistic human cinema";
    const duration = String(body.duration || "30 minutes").trim();
    const mode = body.mode === "characters" ? "characters" : "movie";
    if (idea.length < 10) {
      return NextResponse.json({ error: "Enter a movie idea with at least 10 characters." }, { status: 400 });
    }

    const instructions = mode === "characters"
      ? `You are the character design writer for BRASSAY STUDIOS. Style: ${styleName}. Return only valid JSON with title, logline, synopsis, and exactly 5 characters, each with name, description, and prompt. Create distinctive, repeatable designs and detailed image-generator prompts. For live action use photorealistic believable humans; for anime use polished Japanese 2D animation.`
      : `You are the cinematic story and storyboard writer for BRASSAY STUDIOS. Style: ${styleName}. Return only valid JSON with title, logline, synopsis, and exactly 6 sequential scenes, each with title, description, and prompt. Prompts must specify subject, action, emotion, environment, camera, lighting, style and continuity. Maintain consistent characters and physically plausible movement. Avoid flicker, face drift, morphing and generic AI visuals.`;
    const input = mode === "characters"
      ? `Create five original character designs in ${styleName} for a ${genre} movie: ${idea}. Planned length: ${duration}. Return one valid JSON object.`
      : `Create a ${duration} ${genre} movie concept in ${styleName} based on: ${idea}. Include a compelling summary and six sequential production-ready scenes. Return one valid JSON object.`;

    // Groq offers a limited free API tier. It replaces the paid OpenAI API for text generation only.
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [
          { role: "system", content: instructions },
          { role: "user", content: input }
        ],
        response_format: { type: "json_object" },
        temperature: 0.7
      })
    });
    const result = await response.json();
    if (!response.ok) {
      const message = result.error?.message || "Free AI provider request failed.";
      return NextResponse.json({ error: message }, { status: response.status });
    }
    const output = result.choices?.[0]?.message?.content;
    if (typeof output !== "string" || !output.trim()) {
      return NextResponse.json({ error: "The AI returned an empty result." }, { status: 502 });
    }
    const movie = JSON.parse(output);
    if (!movie.title || typeof movie.title !== "string") {
      return NextResponse.json({ error: "The AI response did not include a movie title." }, { status: 502 });
    }
    if (mode === "characters") {
      const characters: Character[] = movie.characters || [];
      if (characters.length !== 5 || characters.some(c => !c.name || !c.description || !c.prompt)) {
        return NextResponse.json({ error: "The AI returned incomplete character designs." }, { status: 502 });
      }
      return NextResponse.json({ title: movie.title, logline: movie.logline || "", synopsis: movie.synopsis || "", characters });
    }
    const scenes: Scene[] = (movie.scenes || []).map((s: Scene & { visual_prompt?: string }) => ({
      title: s.title, description: s.description, prompt: s.prompt || s.visual_prompt || ""
    }));
    if (scenes.length !== 6 || scenes.some(s => !s.title || !s.description || !s.prompt)) {
      return NextResponse.json({ error: "The AI returned incomplete scenes." }, { status: 502 });
    }
    return NextResponse.json({ title: movie.title, logline: movie.logline || "", synopsis: movie.synopsis || "", genre, duration, scenes });
  } catch (error) {
    console.error("Movie generation error:", error);
    return NextResponse.json({ error: "Movie generation failed. Please try again." }, { status: 500 });
  }
}
