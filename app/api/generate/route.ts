
import OpenAI from "openai";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key is not configured." },
        { status: 500 }
      );
    }

    const { prompt, genre, duration } = await request.json();

    const openai = new OpenAI({ apiKey });

    const response = await openai.responses.create({
      model: "gpt-5",
      input: `Create a movie storyboard.
Idea: ${prompt}
Genre: ${genre}
Duration: ${duration}

Return ONLY valid JSON with:
title, logline, genre, duration,
scenes (array of objects with number, title,
description, visual), and note.`
    });

    const result = JSON.parse(response.output_text);

    return NextResponse.json(result);

  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Movie generation failed. Check your API setup." },
      { status: 500 }
    );
  }
}
import { NextResponse } from "next/server";

const sceneIdeas = [
  ["The First Signal", "A strange discovery pulls the hero away from ordinary life."],
  ["Crossing the Line", "A risky choice reveals what the hero stands to lose."],
  ["The Turning Point", "A new clue changes the meaning of everything so far."],
  ["Into the Unknown", "The hero faces the central challenge with no easy way back."],
  ["A New Beginning", "The final image leaves the audience with one last question."],
];

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Please send a movie idea." }, { status: 400 });
    }

    const { prompt, genre, duration } = body as { prompt?: unknown; genre?: unknown; duration?: unknown };
    if (typeof prompt !== "string" || prompt.trim().length < 10) {
      return NextResponse.json({ error: "Add at least 10 characters describing your movie idea." }, { status: 400 });
    }

    const safeGenre = typeof genre === "string" ? genre : "Adventure";
    const safeDuration = typeof duration === "string" ? duration : "Short film";
    const words = prompt.trim().split(/\s+/).slice(0, 5).join(" ");
    const title = words.length > 36 ? `${words.slice(0, 33).trim()}…` : words;

    return NextResponse.json({
      title: title.charAt(0).toUpperCase() + title.slice(1),
      logline: `A ${safeGenre.toLowerCase()} story inspired by: ${prompt.trim()}`,
      genre: safeGenre,
      duration: safeDuration,
      scenes: sceneIdeas.map(([name, description], index) => ({
        number: index + 1,
        title: name,
        description,
        visual: `Cinematic ${safeGenre.toLowerCase()} scene ${index + 1}, atmospheric lighting, widescreen composition`,
      })),
      note: "Starter demo: connect an AI provider to generate a unique screenplay and visuals.",
    });
  } catch {
    return NextResponse.json({ error: "We couldn't read that request. Please try again." }, { status: 400 });
  }
}
