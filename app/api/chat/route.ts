import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * BRASSAY independence mode intentionally makes no request to hosted AI APIs.
 * Re-enable this route only after a BRASSAY-controlled local model worker is
 * connected and authenticated through the private engine service.
 */
export async function POST() {
  return NextResponse.json({
    error: "BRASSAY's independent language-model worker is not installed yet. No third-party AI service was contacted."
  }, { status: 503 });
}
