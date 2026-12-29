/** 
 * BRASSAY production pipeline contracts and offline-safe helpers.
 *
 * This module deliberately does not claim to contain trained neural models.
 * It prepares consistent assets and timelines for future BRASSAY-owned models
 * while keeping the current browser renderer independent of paid APIs.
 */

export type CharacterBibleEntry = {
  id: string;
  name: string;
  ageDescription: string;
  appearance: string;
  wardrobe: string;
  voiceDescription: string;
  personality: string;
  visualStyle: "cinematic-realism" | "japanese-anime";
};

export type CharacterReferencePack = {
  characterId: string;
  canonicalDescription: string;
  imagePrompt: string;
  negativePrompt: string;
};

export type ProductionScene = {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
  characterIds: string[];
  dialogue?: Array<{ characterId: string; text: string }>;
};

export type ProductionTimeline = {
  title: string;
  width: number;
  height: number;
  fps: number;
  scenes: ProductionScene[];
  totalDurationSeconds: number;
};

export type EngineCapability = "available" | "browser-assisted" | "not-built";

export const BRASSAY_ENGINE_CAPABILITIES: Record<string, EngineCapability> = {
  imagePromptAndReferencePreparation: "available",
  neuralImageSynthesis: "not-built",
  localAnimaticRendering: "available",
  neuralVideoSynthesis: "not-built",
  characterBibleAndContinuity: "available",
  neuralVoiceSynthesis: "not-built",
  browserSpeechPreview: "browser-assisted",
  browserTimelineAssembly: "available",
  nativeMp4Encoding: "browser-assisted"
};

function clean(value: string, max = 500): string {
  return value.trim().replace(/\s+/g, " ").slice(0, max);
}

/** Reuses one canonical appearance description in every scene prompt. */
export function buildCharacterReferencePack(character: CharacterBibleEntry): CharacterReferencePack {
  const canonicalDescription = [
    character.name,
    character.ageDescription,
    character.appearance,
    `wardrobe: ${character.wardrobe}`,
    `personality: ${character.personality}`,
    `visual style: ${character.visualStyle}`
  ].map(part => clean(part)).filter(Boolean).join("; ");

  return {
    characterId: character.id,
    canonicalDescription,
    imagePrompt: `Character reference sheet, full-body front, side and three-quarter views. ${canonicalDescription}. Neutral studio lighting, clear silhouette, consistent proportions, no text, original design.`,
    negativePrompt: "different face, changing hairstyle, changing costume, inconsistent proportions, extra limbs, duplicate character, watermark, text"
  };
}

/** Adds the same character identity anchors to a scene prompt. */
export function applyCharacterContinuity(
  scenePrompt: string,
  characterIds: string[],
  references: CharacterReferencePack[]
): string {
  const anchors = characterIds
    .map(id => references.find(reference => reference.characterId === id)?.canonicalDescription)
    .filter((value): value is string => Boolean(value));
  return [clean(scenePrompt, 1800), ...anchors.map(anchor => `Character continuity anchor: ${anchor}`)].join("\n\n");
}

export function createProductionTimeline(input: {
  title: string;
  scenes: Array<{
    id?: string;
    title?: string;
    description?: string;
    durationSeconds?: number;
    characterIds?: string[];
    dialogue?: Array<{ characterId: string; text: string }>;
  }>;
}): ProductionTimeline {
  const scenes = input.scenes.map((scene, index): ProductionScene => ({
    id: scene.id || `scene-${index + 1}`,
    title: clean(scene.title || `Scene ${index + 1}`, 100),
    description: clean(scene.description || "", 1800),
    durationSeconds: Math.max(1, Math.min(60, scene.durationSeconds || 5)),
    characterIds: [...new Set(scene.characterIds || [])],
    dialogue: (scene.dialogue || []).map(line => ({
      characterId: line.characterId,
      text: clean(line.text, 2000)
    }))
  }));

  return {
    title: clean(input.title || "BRASSAY Movie", 120),
    width: 1280,
    height: 720,
    fps: 24,
    scenes,
    totalDurationSeconds: scenes.reduce((total, scene) => total + scene.durationSeconds, 0)
  };
}

/** Selects a browser-supported recording format; MP4 is not guaranteed on Android. */
export function getBrowserMovieMimeType(): { mimeType: string; extension: "mp4" | "webm" } | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates: Array<{ mimeType: string; extension: "mp4" | "webm" }> = [
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" }
  ];
  return candidates.find(candidate => MediaRecorder.isTypeSupported(candidate.mimeType)) || null;
}

/** Uses operating-system/browser voices for preview; this is not BRASSAY neural TTS. */
export function speakWithDeviceVoice(text: string, options?: {
  rate?: number;
  pitch?: number;
  lang?: string;
  voice?: SpeechSynthesisVoice;
}): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    return false;
  }
  const utterance = new SpeechSynthesisUtterance(clean(text, 4000));
  utterance.rate = Math.max(0.5, Math.min(2, options?.rate ?? 1));
  utterance.pitch = Math.max(0, Math.min(2, options?.pitch ?? 1));
  if (options?.lang) utterance.lang = options.lang;
  if (options?.voice) utterance.voice = options.voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  return true;
}
