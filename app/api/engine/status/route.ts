import { NextResponse } from "next/server";
import { getBrassayEngineHealth } from "@/lib/engine/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public, non-secret engine status.
 * Never returns worker URLs, access tokens, or environment variable values.
 */
export async function GET() {
  const health = await getBrassayEngineHealth();

  return NextResponse.json(
    {
      studio: "BRASSAY STUDIOS",
      engine: health.engineName,
      state: !health.configured
        ? "not_configured"
        : health.reachable
          ? "online"
          : "offline",
      version: health.version ?? null,
      capabilities: health.capabilities,
      message: health.reachable
        ? "BRASSAY-controlled worker is responding."
        : "BRASSAY-controlled worker is not connected. Browser story planning and animatic tools remain available.",
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}
