import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Reports the authenticated studio owner's connection to BRASSAY.
 * This endpoint never uses or exposes a Supabase service-role key.
 * Owner identity is verified by Supabase Auth, then matched to the
 * server-configured BRASSAY_OWNER_EMAIL.
 */
export async function GET(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;
  const ownerEmail = process.env.BRASSAY_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();

  if (!supabaseUrl || !supabaseKey || !ownerEmail) {
    return NextResponse.json(
      {
        connected: false,
        ownerVerified: false,
        engineStatus: "configuration_required",
        message: "Set the Supabase URL, publishable/anon key, and BRASSAY_OWNER_EMAIL in Vercel.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!token) {
    return NextResponse.json(
      { connected: false, ownerVerified: false, engineStatus: "sign_in_required" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const authResponse = await fetch(new URL("/auth/v1/user", supabaseUrl), {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!authResponse.ok) {
      return NextResponse.json(
        { connected: false, ownerVerified: false, engineStatus: "invalid_session" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const user = await authResponse.json();
    const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
    const ownerVerified = Boolean(user.id && email && email === ownerEmail);

    if (!ownerVerified) {
      return NextResponse.json(
        { connected: false, ownerVerified: false, engineStatus: "not_studio_owner" },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      {
        connected: true,
        ownerVerified: true,
        ownerEmail: email,
        engineStatus: "owner_connected_engine_in_development",
        privateEngine: {
          mode: "BRASSAY local-first",
          storyPlanner: "available",
          localVideoRendering: "available",
          imageGeneration: "foundation_added_runtime_not_configured",
          videoGeneration: "foundation_added_runtime_not_configured",
          voiceGeneration: "foundation_added_runtime_not_configured",
          gpuWorker: "not_connected",
          paidProviderCalls: false,
        },
        message: "Studio owner identity verified. Story planning and local animatic rendering are available. Private image, neural video, neural voice, and GPU worker foundations are present, but trained models and GPU inference are not configured; neural generation remains disabled.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { connected: false, ownerVerified: false, engineStatus: "verification_unavailable" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
