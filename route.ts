
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key is missing." },
        { status: 500 }
      );
    }

    const { prompt, genre, duration } = await request.json();

    if (typeof prompt !== "string" || prompt.trim().length < 10) {
      return NextResponse.json(
        { error: "Please enter a longer movie idea." },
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
          "You are the BRASSAY AI MOVIE MAKER screenwriter. Return valid JSON with title, logline, genre, duration, scenes and note. Include exactly 6 scenes. Each scene must have number, title, description and visual.",
        input: `Movie idea: ${prompt}. Genre: ${genre}. Duration: ${duration}.`,
        text: { format: { type: "json_object" } }
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error?.message || "OpenAI request failed." },
        { status: response.status }
      );
    }

    const output = data.output
      ?.flatMap((item: any) => item.content || [])
      .find((item: any) => item.type === "output_text")?.text;

    if (!output) {
      throw new Error("No movie storyboard was returned.");
    }

    return NextResponse.json(JSON.parse(output));
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Movie generation failed. Please try again." },
      { status: 500 }
    );
  }
}
