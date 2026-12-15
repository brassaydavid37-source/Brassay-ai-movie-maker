import { NextResponse } from "next/server";

export const runtime = "nodejs";
const POLICY_VERSION = "2026-12-15";

async function getUser(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "").trim();
  if (!url || !publicKey || !serviceKey) throw new Error("Privacy services are not configured.");
  if (!token) throw new Error("Sign in is required.");
  const response = await fetch(new URL("/auth/v1/user", url), { headers: { apikey: publicKey, Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!response.ok) throw new Error("Session could not be verified.");
  return { url, serviceKey, user: await response.json() as { id: string } };
}

export async function POST(request: Request) {
  try {
    const { url, serviceKey, user } = await getUser(request);
    const body = await request.json();
    const allowed = new Set(["privacy_notice", "terms_of_service"]);
    if (!allowed.has(body.consentType) || body.accepted !== true) return NextResponse.json({ error: "A valid affirmative consent is required." }, { status: 400 });
    const response = await fetch(new URL("/rest/v1/privacy_consents", url), {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ user_id: user.id, policy_version: POLICY_VERSION, consent_type: body.consentType, accepted: true }),
      cache: "no-store"
    });
    if (!response.ok) return NextResponse.json({ error: "Could not save consent. Apply the privacy migration first." }, { status: 502 });
    return NextResponse.json({ saved: true, policyVersion: POLICY_VERSION }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save consent." }, { status: 401 });
  }
}
