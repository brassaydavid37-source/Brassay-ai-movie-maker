/**
 * BRASSAY engine contracts.
 *
 * All model execution is behind this studio-owned interface. Adapters must be
 * implemented by BRASSAY and must not silently forward customer data to a
 * third-party generation API.
 */

export type EngineTask = "text" | "image" | "video" | "audio";

export type EngineJobStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export interface EngineCapabilities {
  text: boolean;
  image: boolean;
  video: boolean;
  audio: boolean;
  browserAnimatic: boolean;
}

export interface EngineJobRequest {
  task: EngineTask;
  projectId: string;
  prompt: string;
  inputAssets?: string[];
  options?: Record<string, string | number | boolean>;
}

export interface EngineJob {
  id: string;
  task: EngineTask;
  status: EngineJobStatus;
  progress: number;
  outputAssets: string[];
  error?: string;
}

export interface EngineHealth {
  configured: boolean;
  reachable: boolean;
  engineName: "BRASSAY Local Worker";
  version?: string;
  capabilities: EngineCapabilities;
}

/**
 * Future worker adapters implement this contract. The web app talks only to
 * BRASSAY routes; model-specific details remain inside the worker.
 */
export interface BrassayEngineAdapter {
  health(): Promise<EngineHealth>;
  submit(request: EngineJobRequest): Promise<EngineJob>;
  getJob(jobId: string): Promise<EngineJob>;
}
