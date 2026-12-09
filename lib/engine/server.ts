import type { EngineCapabilities, EngineHealth } from "./contracts";

const browserCapabilities: EngineCapabilities = {
  text: true,
  image: false,
  video: false,
  audio: false,
  browserAnimatic: true,
};

/**
 * Reports the state of the optional BRASSAY-controlled worker.
 *
 * BRASSAY_ENGINE_URL must point to infrastructure operated by BRASSAY.
 * This module deliberately does not fall back to a hosted generation vendor.
 */
export async function getBrassayEngineHealth(): Promise<EngineHealth> {
  const baseUrl = process.env.BRASSAY_ENGINE_URL?.trim().replace(/\/+$/, "");
  const token = process.env.BRASSAY_ENGINE_TOKEN;

  if (!baseUrl) {
    return {
      configured: false,
      reachable: false,
      engineName: "BRASSAY Local Worker",
      capabilities: browserCapabilities,
    };
  }

  try {
    const response = await fetch(`${baseUrl}/health`, {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      return {
        configured: true,
        reachable: false,
        engineName: "BRASSAY Local Worker",
        capabilities: browserCapabilities,
      };
    }

    const payload = (await response.json()) as {
      name?: string;
      version?: string;
      capabilities?: Partial<EngineCapabilities>;
    };

    // A worker may only advertise capabilities that it explicitly reports.
    const reported = payload.capabilities ?? {};
    return {
      configured: true,
      reachable: true,
      engineName: "BRASSAY Local Worker",
      version: typeof payload.version === "string" ? payload.version : undefined,
      capabilities: {
        text: reported.text === true,
        image: reported.image === true,
        video: reported.video === true,
        audio: reported.audio === true,
        browserAnimatic: true,
      },
    };
  } catch {
    return {
      configured: true,
      reachable: false,
      engineName: "BRASSAY Local Worker",
      capabilities: browserCapabilities,
    };
  }
}
