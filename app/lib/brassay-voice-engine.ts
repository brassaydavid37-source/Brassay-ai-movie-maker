/**
 * BRASSAY private voice engine contract.
 * Device SpeechSynthesis preview is not a BRASSAY neural voice model.
 */
export type BrassayVoiceJob = {
  projectId: string;
  characterId: string;
  text: string;
  language: string;
  voiceProfile?: string;
  emotion?: "neutral" | "happy" | "sad" | "angry" | "fearful" | "whisper";
  format?: "wav" | "flac";
};
export type BrassayVoiceReadiness = {
  status: "not_configured";
  capability: "private_neural_voice";
  required: string[];
  message: string;
};

export function validateBrassayVoiceJob(job: BrassayVoiceJob): string[] {
  const errors: string[] = [];
  if (!job.projectId?.trim()) errors.push("Project ID is required.");
  if (!job.characterId?.trim()) errors.push("Character ID is required.");
  if (!job.text?.trim()) errors.push("Dialogue text is required.");
  if (job.text?.length > 5000) errors.push("Dialogue must be 5,000 characters or fewer per job.");
  if (!job.language?.trim()) errors.push("A language code is required.");
  return errors;
}

export function getBrassayVoiceReadiness(env: Record<string, string | undefined> = {}): BrassayVoiceReadiness {
  const required = ["BRASSAY_VOICE_WORKER_URL", "BRASSAY_VOICE_MODEL_ID", "BRASSAY_VOICE_MODEL_VERSION"];
  const missing = required.filter(key => !env[key]?.trim());
  return {
    status: "not_configured",
    capability: "private_neural_voice",
    required: missing.length ? missing : ["licensed voice training data, trained weights, speaker-consent records, and audio-quality evaluation"],
    message: "Browser/device voice preview may be available. BRASSAY neural voice synthesis is not enabled."
  };
}
