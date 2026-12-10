import { NextResponse } from "next/server";
import { verifyBrassayUser } from "@/lib/brassay-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await verifyBrassayUser(request);
  if (!user) {
    return NextResponse.json({ error: "Please sign in before using BRASSAY voice tools." }, { status: 401 });
  }

  // Fail closed until a BRASSAY-controlled local speech model is installed.
  // This endpoint intentionally makes no hosted AI request and creates no charge.
  return NextResponse.json({
    error: "BRASSAY local voice synthesis is not installed yet. Import an audio recording from your device instead.",
    generationReady: false
  }, { status: 503 });
}
