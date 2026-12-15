import { NextResponse } from "next/server";

export const runtime = "nodejs";

const categories = new Set(["auth","project","production","media","billing","credits","account","admin","security"]);
const events = new Set([
  "auth.sign_in","auth.sign_out","auth.sign_in_failed",
  "project.created","project.updated","project.deleted","project.imported","project.exported",
  "production.story_started","production.job_queued","production.job_completed","production.job_failed",
  "media.uploaded","media.deleted","media.exported",
  "billing.checkout_created","billing.payment_succeeded","billing.payment_failed","billing.refund_issued",
  "credits.purchased","credits.consumed","credits.refunded","credits.adjusted",
  "account.profile_updated","security.access_denied","admin.role_changed"
]);
const safeMetadataKeys = new Set(["format","genre","style","duration","mode","jobType","mediaType","creditAmount","currency","provider","failureCode","projectTitle"]);

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (!url || !publicKey || !serviceKey) {
    return NextResponse.json({ error: "Activity tracking is not fully configured. Add the Supabase service-role key as a server-only Vercel environment variable." }, { status: 503 });
  }
  if (!token) return NextResponse.json({ error: "Sign in is required." }, { status: 401 });

  try {
    const authResponse = await fetch(new URL("/auth/v1/user", url), {
      headers: { apikey: publicKey, Authorization: `Bearer ${token}` }, cache: "no-store"
    });
    if (!authResponse.ok) return NextResponse.json({ error: "Session could not be verified." }, { status: 401 });
    const user = await authResponse.json();
    const body = await request.json();
    const eventName = typeof body.eventName === "string" ? body.eventName : "";
    const category = typeof body.category === "string" ? body.category : "";
    if (!events.has(eventName) || !categories.has(category)) {
      return NextResponse.json({ error: "Unsupported activity event." }, { status: 400 });
    }
    const metadata: Record<string, string | number | boolean> = {};
    if (body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)) {
      for (const [key, value] of Object.entries(body.metadata)) {
        if (safeMetadataKeys.has(key) && (typeof value === "string" || typeof value === "number" || typeof value === "boolean")) {
          metadata[key] = typeof value === "string" ? value.slice(0, 120) : value;
        }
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
