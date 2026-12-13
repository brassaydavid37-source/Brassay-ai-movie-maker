/**
 * BRASSAY private image engine contract.
 * This is production orchestration scaffolding, not a trained image model.
 * No image is fabricated when model weights/runtime are absent.
 */
export type BrassayImageStyle = "cinematic-realism" | "japanese-anime" | "chinese-animation" | "african-cinema";
export type BrassayImageRequest = {
  prompt: string;
  style: BrassayImageStyle;
  width?: number;
  height?: number;
  seed?: number;
  characterAnchor?: string;
};
export type BrassayEngineResult<T> =
  | { status: "ready"; output: T; model: string }
  | { status: "not_configured"; capability: string; required: string[]; message: string };

export function validateBrassayImageRequest(input: BrassayImageRequest): string[] {
  const errors: string[] = [];
  if (!input.prompt?.trim()) errors.push("A non-empty image prompt is required.");
  if (input.prompt?.length > 4000) errors.push("Image prompt must be 4,000 characters or fewer.");
  const width = input.width ?? 1024;
  const height = input.height ?? 1024;
  if (![512, 768, 1024, 1280].includes(width)) errors.push("Unsupported image width.");
  if (![512, 768, 1024, 1280].includes(height)) errors.push("Unsupported image height.");
  return errors;
}

/** Honest readiness gate: only reports ready when a real BRASSAY runtime is configured. */
export function getBrassayImageReadiness(env: Record<string, string | undefined> = {}): BrassayEngineResult<never> {
  const required = ["BRASSAY_IMAGE_WORKER_URL", "BRASSAY_IMAGE_MODEL_ID"];
  const missing = required.filter(key => !env[key]?.trim());
  return missing.length
    ? { status: "not_configured", capability: "private_image_generation", required: missing, message: "BRASSAY image model weights and a private inference worker are not configured. Prompt preparation is available; image synthesis is not." }
    : { status: "not_configured", capability: "private_image_generation", required: ["validated model weights and authenticated worker health check"], message: "Worker settings exist, but image generation remains disabled until model health and output validation pass." };
}
