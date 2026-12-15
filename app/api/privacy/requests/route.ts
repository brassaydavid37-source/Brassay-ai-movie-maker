import { NextResponse } from "next/server";

export const runtime = "nodejs";

async function authenticate(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "").trim();
  if (!url || !publicKey || !serviceKey) throw new Error("Privacy services are not configured.");
  if (!token) throw new Error("Sign in is required.");
  const auth = await fetch(new URL("/auth/v1/user", url), { headers: { apikey: publicKey, Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!auth.ok) throw new Error("Session could not be verified.");
  return { url, serviceKey, user: await auth.json() as { id: string } };
}

export async function POST(request: Request) {
  try {
    const { url, serviceKey, user } = await authenticate(request);
    const body = await request.json();
    const requestType = body.requestType;
    if (!["access", "correction", "deletion"].includes(requestType)) return NextResponse.json({ error: "Unsupported request type." }, { status: 400 });
    const details = typeof body.details === "string" ? body.details.trim().slice(0, 1000) : null;
    const response = await fetch(new URL("/rest/v1/privacy_requests", url), {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ user_id: user.id, request_type: requestType, details }),
      cache: "no-store"
    });
    if (!response.ok) return NextResponse.json({ error: "Could not submit request. Apply the privacy migration first." }, { status: 502 });
    const rows = await response.json();
    return NextResponse.json({ submitted: true, request: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not submit request." }, { status: 401 });
  }
}

export async function GET(request: Request) {
  try {
    const { url, serviceKey, user } = await authenticate(request);
    const profile = await fetch(new URL(`/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`, url), {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }, cache: "no-store"
    });
    const profiles = await profile.json();
    if (!profile.ok || !["owner", "admin"].includes(profiles?.[0]?.role)) return NextResponse.json({ error: "Owner access required." }, { status: 403 });
    const response = await fetch(new URL("/rest/v1/privacy_requests?select=id,user_id,request_type,details,status,created_at,updated_at&order=created_at.desc&limit=100", url), {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }, cache: "no-store"
    });
    if (!response.ok) return NextResponse.json({ error: "Could not load privacy requests." }, { status: 502 });
    return NextResponse.json({ requests: await response.json() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load requests." }, { status: 401 });
  }
}
