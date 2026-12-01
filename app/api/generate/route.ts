
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key is missing. Add OPENAI_API_KEY in Vercel." },
        { status: 500 }
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Please enter a valid movie idea." },
        { status: 400 }
      );
    }

    const idea = String(body.idea || body.prompt || "").trim();
    const genre = String(body.genre || "Adventure");
    const duration = String(body.duration || "30 minutes");

    if (idea.length < 10) {
      return NextResponse.json(
        { error: "Please enter a movie idea with at least 10 characters." },
        { status: 400 }
      );
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        instructions:
          "You are a professional Hollywood and anime movie screenwriter for BRASSAY STUDIOS. Create exactly six detailed movie scenes. Return valid JSON only. Use this structure: { title: string, logline: string, scenes: [{ title: string, description: string, visual_prompt: string }] }. Every scene must have all three fields. Make the scenes exciting, coherent, cinematic, and suitable for AI video generation.",
        input: `Create a ${duration} ${genre} movie based on this idea: ${idea}`,
        text: {
          format: {
            type: "json_object"
          }
        }
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            result.error?.message ||
            "OpenAI could not generate the movie. Please try again.",
        },
        { status: response.status }
      );
    }

    const outputText = result.output
      ?.flatMap((item: any) => item.content || [])
      .find((item: any) => item.type === "output_text")?.text;

    if (!outputText) {
      return NextResponse.json(
        { error: "The AI returned an empty response. Please try again." },
        { status: 500 }
      );
    }

    const movie = JSON.parse(outputText);

    if (
      !movie.title ||
      !Array.isArray(movie.scenes) ||
      movie.scenes.length !== 6 ||
      movie.scenes.some(
        (scene: any) =>
          !scene.title || !scene.description || !scene.visual_prompt
      )
    ) {
      return NextResponse.json(
        { error: "The generated movie was incomplete. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      title: movie.title,
      logline: movie.logline || "",
      genre,
      duration,
      scenes: movie.scenes,
    });
  } catch (error) {
    console.error("Movie generation error:", error);

    return NextResponse.json(
      { error: "Something went wrong while generating your movie." },
      { status: 500 }
    );
  }
}
