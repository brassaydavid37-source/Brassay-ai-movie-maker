/**
 * Contract for a future BRASSAY-owned/self-hosted GPU inference worker.
 * This file deliberately does not call an external paid provider or pretend
 * that a GPU worker exists. The web app must fail closed until configured.
 */
export type BrassayWorkerCapability = "image" | "video" | "voice";
export type BrassayWorkerHealth = {
  workerId: string;
  capabilities: BrassayWorkerCapability[];
  modelVersions: Partial<Record<BrassayWorkerCapability, string>>;
  healthy: boolean;
  checkedAt: string;
};
export type BrassayWorkerConfig = {
  baseUrl?: string;
  authToken?: string;
  allowedCapabilities: BrassayWorkerCapability[];
};

export function getBrassayGpuWorkerReadiness(env: Record<string, string | undefined> = {}) {
  const required = ["BRASSAY_GPU_WORKER_URL", "BRASSAY_GPU_WORKER_TOKEN"];
  const missing = required.filter(key => !env[key]?.trim());
  return {
    status: "not_configured" as const,
    capability: "private_gpu_inference",
    required: missing.length ? missing : ["worker health endpoint, GPU capacity, model mounts, queue, storage, and security validation"],
    message: "No private BRASSAY GPU worker is connected. Do not submit inference jobs until an authenticated worker passes health checks."
  };
}

/** Rejects unsafe worker URLs before any future server-side request is made. */
export function validateBrassayWorkerUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}
