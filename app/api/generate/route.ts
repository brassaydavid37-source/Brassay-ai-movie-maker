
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

    const body = await request.json();
    const idea = body.idea || body.prompt || "";
    const genre = body.genre || "Adventure";
    const duration = body.duration || "30";

    if (typeof idea !== "string" || idea.trim().length < 10) {
      return NextResponse.json(
        { error: "Please enter a movie idea with at least 10 characters." },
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
          instructions: `You are the professional screenwriter for BRASSAY STUDIOS.

Create an original cinematic movie storyboard.
Return valid JSON only.

Create exactly 6 scenes.

Return this structure:
{
  "title": "Movie title",
  "logline": "Movie summary",
  "scenes": [
    {
      "title": "Scene title",
      "description": "Scene description",
      "visual_prompt": "Detailed cinematic AI video prompt"
    }
  ]
}

Every scene must contain title, description and visual_prompt.`,
          input: `Movie idea: ${idea.trim()}
Genre: ${String(genre)}
Duration: ${String(duration)} minutes`,
          text: {
            format: { type: "json_object" }
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error?.message || "OpenAI request failed." },
        { status: response.status }
      );
    }

    const output = data.output
      ?.flatMap((item: any) => item.content || [])
      .find((item: any) => item.type === "output_text")
      ?.text;

    if (!output) {
      throw new Error("No movie storyboard was returned.");
    }

    const movie = JSON.parse(output);

    if (!movie.title || !Array.isArray(movie.scenes) ||
        movie.scenes.length !== 6) {
      throw new Error("Invalid movie storyboard returned.");
    }

    return NextResponse.json({
      title: movie.title,
      logline: movie.logline || "",
      scenes: movie.scenes.map((scene: any) => ({
        title: scene.title || "",
        description: scene.description || "",
        visual_prompt: scene.visual_prompt || ""
      }))
    });

  } catch (error) {
    console.error("Movie Generator Error:", error);

    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : "Movie generation failed."
      },
      { status: 500 }
    );
  }
}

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

    const body = await request.json();
    const idea = body.idea || body.prompt || "";
    const genre = body.genre || "Adventure";
    const duration = body.duration || "30";

    if (typeof idea !== "string" || idea.trim().length < 10) {
      return NextResponse.json(
        { error: "Please enter a movie idea with at least 10 characters." },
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
          instructions: `You are the professional screenwriter for BRASSAY STUDIOS.

Create an original cinematic movie storyboard.
Return valid JSON only.

Create exactly 6 scenes.

Return this structure:
{
  "title": "Movie title",
  "logline": "Movie summary",
  "scenes": [
    {
      "title": "Scene title",
      "description": "Scene description",
      "visual_prompt": "Detailed cinematic AI video prompt"
    }
  ]
}

Every scene must contain title, description and visual_prompt.`,
          input: `Movie idea: ${idea.trim()}
Genre: ${String(genre)}
Duration: ${String(duration)} minutes`,
          text: {
            format: { type: "json_object" }
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error?.message || "OpenAI request failed." },
        { status: response.status }
      );
    }

    const output = data.output
      ?.flatMap((item: any) => item.content || [])
      .find((item: any) => item.type === "output_text")
      ?.text;

    if (!output) {
      throw new Error("No movie storyboard was returned.");
    }

    const movie = JSON.parse(output);

    if (!movie.title || !Array.isArray(movie.scenes) ||
        movie.scenes.length !== 6) {
      throw new Error("Invalid movie storyboard returned.");
    }

    return NextResponse.json({
      title: movie.title,
      logline: movie.logline || "",
      scenes: movie.scenes.map((scene: any) => ({
        title: scene.title || "",
        description: scene.description || "",
        visual_prompt: scene.visual_prompt || ""
      }))
    });

  } catch (error) {
    console.error("Movie Generator Error:", error);

    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : "Movie generation failed."
      },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key is missing. Add it to Vercel Environment Variables." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const prompt = body.prompt;
    const genre = body.genre || "Adventure";
    const duration = body.duration || "30 minutes";

    if (
      typeof prompt !== "string" ||
      prompt.trim().length < 10
    ) {
      return NextResponse.json(
        { error: "Please enter a movie idea with at least 10 characters." },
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
          instructions: `
You are the professional screenwriter for BRASSAY STUDIOS.

Create an exciting, original, professional movie storyboard.

Return valid JSON only, with this structure:
{
  "title": "Movie title",
  "logline": "Short movie summary",
  "genre": "Movie genre",
  "duration": "Movie duration",
  "scenes": [
    {
      "number": 1,
      "title": "Scene title",
      "description": "Detailed scene description",
      "visual": "Detailed cinematic visual prompt"
    }
  ],
  "note": "Production notes"
}

Create exactly 6 scenes.
Every scene must include number, title, description and visual.
Make the visual prompts cinematic and suitable for AI video generation.
`,
          input: `
Movie idea: ${prompt.trim()}
Genre: ${String(genre).slice(0, 100)}
Duration: ${String(duration).slice(0, 50)}
`,
          text: {
            format: {
              type: "json_object"
            }
          }
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI error:", data);

      return NextResponse.json(
        {
          error:
            data.error?.message ||
            "OpenAI request failed."
        },
        { status: response.status }
      );
    }

    const output = data.output
      ?.flatMap((item: any) => item.content || [])
      .find((item: any) => item.type === "output_text")
      ?.text;

    if (!output) {
      throw new Error("No movie storyboard was returned.");
    }

    const movie = JSON.parse(output);

    if (
      !movie.title ||
      !movie.logline ||
      !Array.isArray(movie.scenes) ||
      movie.scenes.length !== 6
    ) {
      throw new Error("Invalid movie storyboard returned.");
    }

    return NextResponse.json(movie);

  } catch (error) {
    console.error("BRASSAY Movie Generator Error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Movie generation failed. Please try again."
      },
      { status: 500 }
    );
  }
}
