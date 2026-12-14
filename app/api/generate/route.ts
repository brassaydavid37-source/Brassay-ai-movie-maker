import { NextResponse } from "next/server";

type Scene = { title: string; description: string; prompt: string };
type Character = { name: string; description: string; prompt: string };

function clean(value: unknown, fallback: string, max = 1200) {
  return String(value ?? fallback).trim().slice(0, max) || fallback;
}

function makeCharacters(idea: string, styleName: string, genre: string): Character[] {
  const roles = [
    ["The Lead", "A determined central hero whose personal goal drives the story"],
    ["The Ally", "A loyal companion who brings a different skill and perspective"],
    ["The Mentor", "An experienced guide carrying knowledge of the conflict"],
    ["The Rival", "A formidable opponent with understandable motives"],
    ["The Antagonist", "The principal opposing force whose choices create the central danger"]
  ];
  return roles.map(([role, description], index) => ({
    name: role,
    description: `${description}. Create an original ${genre.toLowerCase()} character connected to this story: ${idea}`,
    prompt: `${styleName} character concept for BRASSAY STUDIOS: ${role}. ${description}. Story context: ${idea}. Distinctive silhouette, memorable face, coherent costume design, expressive pose, full-body character sheet, front and three-quarter views, consistent color palette, production-ready design, no text, no watermark. Character number ${index + 1} of 5.`
  }));
}

function makeScenes(idea: string, styleName: string, genre: string): Scene[] {
  const beats = [
    ["Opening Image", "Establish the world, atmosphere, main character, and a visual detail that hints at the coming conflict."],
    ["The Disruption", "An unexpected event breaks the ordinary world and gives the protagonist a clear problem to solve."],
    ["Commitment", "The protagonist makes a consequential choice and enters unfamiliar territory with a concrete objective."],
    ["Rising Conflict", "Obstacles intensify, relationships are tested, and new information changes the apparent stakes."],
    ["The Turning Point", "A major setback or revelation forces the protagonist to confront the cost of failure and choose a new approach."],
    ["Finale and Resolution", "The protagonist faces the central conflict, makes the decisive choice, and the closing image shows what has changed."]
  ];
  return beats.map(([title, beat], index) => ({
    title,
    description: `${beat} Story premise: ${idea}`,
    prompt: `Create scene ${index + 1} of 6 for a ${genre.toLowerCase()} film in ${styleName}. Premise: ${idea}. Story beat: ${beat} Visual direction: clear subject and action, specific setting, readable emotion, cinematic composition, motivated camera movement, coherent lighting, detailed environment, believable motion, consistent character appearance and wardrobe across every scene. No dialogue, subtitles, logos, or watermark unless separately requested.`
  }));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const idea = clean(body.idea || body.prompt, "", 1200);
    const genre = clean(body.genre, "Adventure", 60);
    const style = typeof body.style === "string" ? body.style : "hollywood";
    const styleNames: Record<string, string> = {
      hollywood: "Hollywood live-action realistic cinema",
      anime: "polished Japanese 2D anime",
      "chinese-cinema": "Chinese cinematic storytelling and visual design",
      "african-cinema": "African cinema grounded in the chosen community and setting",
      worldwide: "worldwide cinema with culturally respectful, original visual design"
    };
    const styleName = styleNames[style] || styleNames.hollywood;
    const duration = clean(body.duration, "30 minutes", 40);
    const mode = body.mode === "characters" ? "characters" : "movie";

    if (idea.length < 10) {
      return NextResponse.json({ error: "Enter a movie idea with at least 10 characters." }, { status: 400 });
    }

    // Built-in deterministic story planning. No hosted AI provider, API key, or GPU is called.
    const title = `BRASSAY: ${idea.split(/[.!?]/)[0].slice(0, 58)}`;
    const logline = `When ${idea.charAt(0).toLowerCase() + idea.slice(1)}, a determined hero must overcome escalating opposition before everything they value is lost.`;
    const synopsis = `A ${genre.toLowerCase()} story planned for ${duration} in ${styleName}. ${idea} The story follows a central hero, a trusted ally, a guide, a rival, and an opposing force through an escalating conflict, a decisive turning point, and a resolution. This is a structured first draft: expand the beats, names, dialogue, locations, and scene count during screenplay development.`;

    if (mode === "characters") {
      return NextResponse.json({
        title, logline, synopsis,
        characters: makeCharacters(idea, styleName, genre),
        generationMode: "built-in-template",
        notice: "Created by BRASSAY's built-in story planner. No external AI API was used."
      });
    }

    return NextResponse.json({
      title, logline, synopsis, genre, duration,
      scenes: makeScenes(idea, styleName, genre),
      generationMode: "built-in-template",
      notice: "Created by BRASSAY's built-in story planner. No external AI API was used."
    });
  } catch {
    return NextResponse.json({ error: "Could not create the movie plan. Please check your inputs and try again." }, { status: 500 });
  }
}
