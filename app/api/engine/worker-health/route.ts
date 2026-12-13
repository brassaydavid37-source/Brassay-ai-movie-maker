import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Owner-only health probe. Worker credentials never leave this server route. */
export async function GET(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const ownerEmail = process.env.BRASSAY_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (!supabaseUrl || !supabaseKey || !ownerEmail) {
    return json({ ok: false, status: "owner_auth_not_configured" }, 503);
  }
  if (!token) return json({ ok: false, status: "sign_in_required" }, 401);

  try {
    const auth = await fetch(new URL("/auth/v1/user", supabaseUrl), {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return json({ ok: false, status: "invalid_session" }, 401);
    const user = await auth.json();
    const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
    if (!user.id || email !== ownerEmail) return json({ ok: false, status: "not_studio_owner" }, 403);
  } catch {
    return json({ ok: false, status: "owner_verification_unavailable" }, 502);
  }

  const base = process.env.BRASSAY_GPU_WORKER_URL?.trim();
  const secret = process.env.BRASSAY_GPU_WORKER_TOKEN?.trim();
  if (!base || !secret) {
    return json({
      ok: false,
      status: "worker_not_connected",
      required: ["BRASSAY_GPU_WORKER_URL", "BRASSAY_GPU_WORKER_TOKEN"],
      message: "No private GPU worker is configured. No inference jobs can run yet.",
    }, 200);
  }

  let healthUrl: URL;
  try {
    healthUrl = new URL("/health", base);
    if (healthUrl.protocol !== "https:" || healthUrl.username || healthUrl.password) {
      return json({ ok: false, status: "worker_url_rejected" }, 503);
    }
  } catch {
    return json({ ok: false, status: "worker_url_invalid" }, 503);
  }

  try {
    const response = await fetch(healthUrl, {
      headers: { Authorization: `Bearer ${secret}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return json({ ok: false, status: "worker_unhealthy", httpStatus: response.status }, 503);
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") return json({ ok: false, status: "worker_response_invalid" }, 503);
    const health = payload as Record<string, unknown>;
    const capabilities = Array.isArray(health.capabilities)
      ? health.capabilities.filter((item): item is string => typeof item === "string" && ["image", "video", "voice"].includes(item))
      : [];
    return json({
      ok: health.healthy === true,
      status: health.healthy === true ? "worker_healthy" : "worker_reports_unhealthy",
      workerId: typeof health.workerId === "string" ? health.workerId.slice(0, 80) : "unknown",
      capabilities,
      modelVersions: health.modelVersions && typeof health.modelVersions === "object" ? health.modelVersions : {},
      checkedAt: new Date().toISOString(),
    }, health.healthy === true ? 200 : 503);
  } catch {
    return json({ ok: false, status: "worker_unreachable" }, 503);
  }
}
