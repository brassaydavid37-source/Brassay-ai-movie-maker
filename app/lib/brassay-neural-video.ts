/**
 * BRASSAY private neural-video engine contract.
 * Separate from brassay-video-engine.ts, which only plans shots.
 */
export type BrassayVideoJob = {
  projectId: string;
  prompt: string;
  imageReferences?: string[];
  characterIds?: string[];
  durationSeconds: number;
  width: number;
  height: number;
  fps: 24 | 25 | 30;
  style: "cinematic-realism" | "japanese-anime" | "chinese-animation" | "african-cinema";
};
export type BrassayVideoReadiness = {
  status: "not_configured";
  capability: "private_neural_video";
  required: string[];
  message: string;
};

export function validateBrassayVideoJob(job: BrassayVideoJob): string[] {
  const errors: string[] = [];
  if (!job.projectId?.trim()) errors.push("Project ID is required.");
  if (!job.prompt?.trim()) errors.push("A video prompt is required.");
  if (!Number.isFinite(job.durationSeconds) || job.durationSeconds < 1 || job.durationSeconds > 30) errors.push("Each neural-video job must be between 1 and 30 seconds.");
  if (![512, 720, 1024, 1280].includes(job.width)) errors.push("Unsupported video width.");
  if (![512, 720, 1024, 1280].includes(job.height)) errors.push("Unsupported video height.");
  if (job.imageReferences && job.imageReferences.length > 8) errors.push("A job can include at most 8 reference images.");
  return errors;
}

export function getBrassayVideoReadiness(env: Record<string, string | undefined> = {}): BrassayVideoReadiness {
  const required = ["BRASSAY_VIDEO_WORKER_URL", "BRASSAY_VIDEO_MODEL_ID", "BRASSAY_VIDEO_MODEL_VERSION"];
  const missing = required.filter(key => !env[key]?.trim());
  return {
    status: "not_configured",
    capability: "private_neural_video",
    required: missing.length ? missing : ["trained weights, worker health check, temporal-coherence evaluation, and export validation"],
    message: "Shot planning and local animatic rendering are available. Neural video synthesis is disabled until a trained BRASSAY model is deployed and validated."
  };
}
