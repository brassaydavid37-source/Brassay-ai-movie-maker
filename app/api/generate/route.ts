
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is missing." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const idea = String(body.idea || body.prompt || "").trim();
    const genre = String(body.genre || "Adventure");
    const duration = String(body.duration || "30 minutes");

    if (idea.length < 10) {
      return NextResponse.json(
        { error: "Enter a movie idea with at least 10 characters." },
        { status: 400 }
      );
    }

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          instructions:
            "You are the professional movie generator for BRASSAY STUDIOS. Return valid JSON with title, logline, and exactly six scenes. Every scene must contain title, description, and visual_prompt.",
          input: `Create a ${duration} ${genre} movie from this idea: ${idea}. Include dialogue and cinematic AI video prompts. Return valid JSON.`,
          text: {
            format: { type: "json_object" }
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: result.error?.message || "OpenAI request failed." },
        { status: response.status }
      );
    }

    const output = result.output
      ?.flatMap((item: any) => item.content || [])
      .find((item: any) => item.type === "output_text")?.text;

    if (!output) {
      return NextResponse.json(
        { error: "No movie was generated." },
        { status: 500 }
      );
    }

    const movie = JSON.parse(output);

    if (
      !movie.title ||
      !Array.isArray(movie.scenes) ||
      movie.scenes.length !== 6 ||
      movie.scenes.some(
        (scene: any) =>
          !scene.title ||
          !scene.description ||
          !scene.visual_prompt
      )
    ) {
      return NextResponse.json(
        { error: "Movie scenes are incomplete." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      title: movie.title,
      logline: movie.logline || "",
      genre,
      duration,
      scenes: movie.scenes
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Movie generation failed. Please try again." },
      { status: 500 }
    );
  }
}
