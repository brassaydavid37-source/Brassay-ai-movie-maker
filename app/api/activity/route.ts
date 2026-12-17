import { NextResponse } from "next/server";

export const runtime = "nodejs";

const eventCategories: Record<string, string> = {
  "auth.sign_in": "auth",
  "auth.sign_out": "auth",
  "auth.sign_in_failed": "auth",
  "project.created": "project",
  "project.updated": "project",
  "project.deleted": "project",
  "project.imported": "project",
  "project.exported": "project",
  "production.story_started": "production",
  "production.job_queued": "production",
  "production.job_completed": "production",
  "production.job_failed": "production",
  "media.uploaded": "media",
  "media.deleted": "media",
  "media.exported": "media",
  "billing.checkout_created": "billing",
  "billing.payment_succeeded": "billing",
  "billing.payment_failed": "billing",
  "billing.refund_issued": "billing",
  "credits.purchased": "credits",
  "credits.consumed": "credits",
  "credits.refunded": "credits",
  "credits.adjusted": "credits",
  "account.profile_updated": "account",
  "security.access_denied": "security",
  "admin.role_changed": "admin"
};
const safeMetadataKeys = new Set([
  "format", "genre", "style", "duration", "mode", "jobType", "mediaType",
  "creditAmount", "currency", "provider", "failureCode", "projectTitle"
]);

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "").trim();

  if (!url || !publicKey || !serviceKey) {
    return NextResponse.json({ error: "Activity tracking is not fully configured. Add the Supabase service-role key as a server-only Vercel environment variable." }, { status: 503 });
  }
  if (!token) return NextResponse.json({ error: "Sign in is required." }, { status: 401 });

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 8192) return NextResponse.json({ error: "Activity payload is too large." }, { status: 413 });

  try {
    const authResponse = await fetch(new URL("/auth/v1/user", url), {
      headers: { apikey: publicKey, Authorization: `Bearer ${token}` }, cache: "no-store"
    });
    if (!authResponse.ok) return NextResponse.json({ error: "Session could not be verified." }, { status: 401 });
    const user = await authResponse.json();
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid activity payload." }, { status: 400 });
    }

    const eventName = typeof body.eventName === "string" ? body.eventName : "";
    const category = typeof body.category === "string" ? body.category : "";
    if (!Object.hasOwn(eventCategories, eventName) || eventCategories[eventName] !== category) {
      return NextResponse.json({ error: "Unsupported activity event or category." }, { status: 400 });
    }

    const metadata: Record<string, string | number | boolean> = {};
    if (body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)) {
      for (const [key, value] of Object.entries(body.metadata)) {
        if (!safeMetadataKeys.has(key)) continue;
        if (typeof value === "string") metadata[key] = value.slice(0, 120);
        else if (typeof value === "number" && Number.isFinite(value)) metadata[key] = value;
        else if (typeof value === "boolean") metadata[key] = value;
      }
    }

    const rpcResponse = await fetch(new URL("/rest/v1/rpc/log_activity", url), {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        p_actor_user_id: user.id,
        p_event_name: eventName,
        p_category: category,
        p_entity_type: typeof body.entityType === "string" ? body.entityType.slice(0, 60) : null,
        p_entity_id: typeof body.entityId === "string" ? body.entityId.slice(0, 100) : null,
        p_outcome: body.outcome === "failure" ? "failure" : "success",
        p_source: "api",
        p_metadata: metadata
      }),
      cache: "no-store"
    });
    if (!rpcResponse.ok) {
      console.error("Activity RPC failed:", await rpcResponse.text());
      return NextResponse.json({ error: "Could not record activity." }, { status: 502 });
    }
    return NextResponse.json({ recorded: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Activity logging failed:", error);
    return NextResponse.json({ error: "Could not record activity." }, { status: 500 });
  }
}
