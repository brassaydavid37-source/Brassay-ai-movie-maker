import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ownerEmail = process.env.BRASSAY_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "").trim();

  if (!url || !publicKey || !serviceKey || !ownerEmail) {
    return NextResponse.json({ error: "Owner activity monitor is not configured." }, { status: 503 });
  }
  if (!token) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  try {
    const auth = await fetch(new URL("/auth/v1/user", url), {
      headers: { apikey: publicKey, Authorization: `Bearer ${token}` }, cache: "no-store"
    });
    if (!auth.ok) return NextResponse.json({ error: "Session expired." }, { status: 401 });
    const user = await auth.json();
    if (String(user.email || "").trim().toLowerCase() !== ownerEmail) {
      return NextResponse.json({ error: "Owner access required." }, { status: 403 });
    }
    const query = new URL("/rest/v1/activity_events", url);
    query.searchParams.set("select", "id,actor_user_id,event_name,category,entity_type,entity_id,outcome,source,metadata,created_at");
    query.searchParams.set("order", "created_at.desc");
    query.searchParams.set("limit", "100");
    const events = await fetch(query, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }, cache: "no-store"
    });
    if (!events.ok) {
      console.error("Owner activity query failed:", await events.text());
      return NextResponse.json({ error: "Could not load activity records. Confirm the audit migration has been applied." }, { status: 502 });
    }
    return NextResponse.json({ events: await events.json() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load customer activity." }, { status: 500 });
  }
}
