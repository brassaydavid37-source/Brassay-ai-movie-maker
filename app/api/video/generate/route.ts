import { NextResponse } from "next/server";
import { verifyBrassayUser } from "@/lib/brassay-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await verifyBrassayUser(request);
  if (!user) {
    return NextResponse.json({ error: "Please sign in before submitting a BRASSAY video job." }, { status: 401 });
  }

  // Fail closed until a BRASSAY-controlled video model, durable queue, and
  // private output storage are installed and verified end to end.
  return NextResponse.json({
    error: "BRASSAY's independent video model is not installed yet. No job was queued and no credits were used. You can still create a local 2D animatic or import your own footage.",
    generationReady: false,
    creditsUsed: 0
  }, { status: 503 });
}
