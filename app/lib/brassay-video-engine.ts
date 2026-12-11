export type BrassayAction = "walk" | "run" | "fight" | "fly" | "swim" | "ride";
export type BrassayEnvironment = "city" | "forest" | "desert" | "mountain" | "ocean" | "space" | "interior";
export type BrassayCamera = "wide" | "push-in" | "tracking" | "orbit" | "low-angle";
export type BrassayMood = "tense" | "hopeful" | "mysterious" | "peaceful" | "energetic";

export type BrassayShot = {
  index: number;
  title: string;
  description: string;
  environment: BrassayEnvironment;
  action: BrassayAction;
  camera: BrassayCamera;
  mood: BrassayMood;
  durationSeconds: number;
  source: "storyboard" | "prompt";
};

const match = (text: string, patterns: RegExp[]) => patterns.some(pattern => pattern.test(text));

/**
 * BRASSAY's deterministic, on-device shot planner.
 * This creates render instructions from text; it is not an AI model and does not
 * synthesize photorealistic pixels. The browser renderer consumes these plans.
 */
export function planBrassayShots(input: {
  prompt: string;
  scenes?: Array<{ title?: string; description?: string; prompt?: string }>;
  defaultDurationSeconds?: number;
}): BrassayShot[] {
  const prompt = input.prompt.trim();
  const scenes: Array<{ title?: string; description?: string; prompt?: string }> = input.scenes?.length
    ? input.scenes
    : prompt.split(/(?<=[.!?])\s+|\n+/).filter(Boolean).slice(0, 8).map((description, i) => ({
        title: ["Opening", "The Discovery", "The Journey", "The Conflict", "The Turning Point", "The Final Stand", "Aftermath", "Closing Image"][i] || `Shot ${i + 1}`,
        description
      }));

  return scenes.slice(0, 12).map((scene, index) => {
    const text = [scene.title, scene.description, scene.prompt, prompt].filter(Boolean).join(" ").toLowerCase();
    const environment: BrassayEnvironment =
      match(text, [/underwater|ocean|sea|ship|island|beach|coast|swim/]) ? "ocean" :
      match(text, [/space|planet|galaxy|starship|astronaut|orbit/]) ? "space" :
      match(text, [/forest|jungle|woods|tree|wild/]) ? "forest" :
      match(text, [/desert|sand|dune|canyon/]) ? "desert" :
      match(text, [/mountain|snow|ice|peak|cliff/]) ? "mountain" :
      match(text, [/room|house|hall|castle|inside|interior|office/]) ? "interior" : "city";

    const action: BrassayAction =
      match(text, [/swim|underwater|dive/]) ? "swim" :
      match(text, [/horse|motorcycle|car chase|ride|riding/]) ? "ride" :
      match(text, [/fly|flying|soar|airborne/]) ? "fly" :
      match(text, [/fight|battle|punch|combat|attack|warrior|duel/]) ? "fight" :
      match(text, [/run|running|chase|sprint|escape/]) ? "run" : "walk";

    const camera: BrassayCamera =
      match(text, [/orbit|circle around|around the hero/]) ? "orbit" :
      match(text, [/tracking|follow|chase/]) ? "tracking" :
      match(text, [/close.?up|push.?in|zoom in/]) ? "push-in" :
      match(text, [/low angle|from below|heroic angle/]) ? "low-angle" : "wide";

    const mood: BrassayMood =
      match(text, [/terror|danger|threat|battle|fear|dark|enemy/]) ? "tense" :
      match(text, [/hope|victory|sunrise|triumph/]) ? "hopeful" :
      match(text, [/secret|mystery|unknown|ancient|curse/]) ? "mysterious" :
      match(text, [/calm|peace|quiet|gentle/]) ? "peaceful" : "energetic";

    return {
      index: index + 1,
      title: (scene.title || `Shot ${index + 1}`).slice(0, 80),
      description: (scene.description || scene.prompt || prompt).slice(0, 1200),
      environment,
      action,
      camera,
      mood,
      durationSeconds: Math.max(2, Math.min(15, input.defaultDurationSeconds || 5)),
      source: input.scenes?.length ? "storyboard" : "prompt"
    };
  });
}
