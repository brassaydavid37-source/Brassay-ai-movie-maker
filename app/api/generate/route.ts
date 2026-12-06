import { NextResponse } from "next/server";

type GeneratedCharacter = {
  name: string;
  description: string;
  prompt: string;
};

type GeneratedScene = {
  title: string;
  description: string;
  prompt: string;
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is missing. Add it to your Vercel environment variables." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const idea = String(body.idea || body.prompt || "").trim();
    const genre = String(body.genre || "Adventure").trim();
    const duration = String(body.duration || "30 minutes").trim();
    const mode = body.mode === "characters" ? "characters" : "movie";

    if (idea.length < 10) {
      return NextResponse.json(
        { error: "Enter a movie idea with at least 10 characters." },
        { status: 400 }
      );
    }

    const instructions =
      mode === "characters"
        ? "You are the character design writer for BRASSAY STUDIOS. Return only valid JSON with: title (string), logline (string), synopsis (string), and characters (array of exactly 5 objects). Each character object must have name, description, and prompt (a detailed visual design prompt for an image generator). Do not include scenes."
        : "You are the professional movie story and storyboard writer for BRASSAY STUDIOS. Return only valid JSON with: title (string), logline (string), synopsis (string), and scenes (array of exactly 6 objects). Each scene object must have title, description, and prompt (a detailed cinematic AI video-generation prompt).";

    const userInput =
      mode === "characters"
        ? `Create five original character designs for a ${genre} movie based on this idea: ${idea}. The planned movie length is ${duration}. Make the character appearances distinctive and consistent with the story. Return the result as one valid JSON object.`
        : `Create a ${duration} ${genre} movie concept based on this idea: ${idea}. Include a compelling story summary and six sequential cinematic scenes. Make each scene prompt useful in an AI video generator. Return the result as one valid JSON object.`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        instructions,
        input: userInput,
        text: { format: { type: "json_object" } },
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: result.error?.message || "OpenAI request failed." },
        { status: response.status }
      );
    }

    const output = result.output
      ?.flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || [])
      .find((item: { type?: string }) => item.type === "output_text")?.text;

    if (!output) {
      return NextResponse.json(
        { error: "The AI returned an empty result. Please try again." },
        { status: 502 }
      );
    }

    const movie = JSON.parse(output);

    if (!movie.title || typeof movie.title !== "string") {
      return NextResponse.json(
        { error: "The AI response did not include a movie title. Please try again." },
        { status: 502 }
      );
    }

    if (mode === "characters") {
      const characters: GeneratedCharacter[] = movie.characters || [];
      if (
        characters.length !== 5 ||
        characters.some((character) => !character.name || !character.description || !character.prompt)
      ) {
        return NextResponse.json(
          { error: "The AI returned incomplete character designs. Please try again." },
          { status: 502 }
        );
      }

      return NextResponse.json({
        title: movie.title,
        logline: movie.logline || "",
        synopsis: movie.synopsis || "",
        characters,
      });
    }

    const scenes: GeneratedScene[] = (movie.scenes || []).map(
      (scene: GeneratedScene & { visual_prompt?: string }) => ({
        title: scene.title,
        description: scene.description,
        // Keep the frontend's expected field name; accept the older visual_prompt name too.
        prompt: scene.prompt || scene.visual_prompt || "",
      })
    );

    if (
      scenes.length !== 6 ||
      scenes.some((scene) => !scene.title || !scene.description || !scene.prompt)
    ) {
      return NextResponse.json(
        { error: "The AI returned incomplete scenes. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      title: movie.title,
      logline: movie.logline || "",
      synopsis: movie.synopsis || "",
      genre,
      duration,
      scenes,
    });
  } catch (error) {
    console.error("Movie generation error:", error);
    return NextResponse.json(
      { error: "Movie generation failed. Please try again." },
      { status: 500 }
    );
  }
}
