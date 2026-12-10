import { NextResponse } from "next/server";
import { verifyBrassayUser } from "@/lib/brassay-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await verifyBrassayUser(request);
  if (!user) {
    return NextResponse.json({ error: "Please sign in to check the BRASSAY engine." }, { status: 401 });
  }

  const rawUrl = process.env.BRASSAY_ENGINE_URL?.trim();
  const token = process.env.BRASSAY_ENGINE_TOKEN;
  if (!rawUrl || !token) {
    return NextResponse.json({
      configured: false,
      online: false,
      message: "BRASSAY's private GPU worker is not connected yet."
    });
  }

  let healthUrl: URL;
  try {
    const baseUrl = new URL(rawUrl);
    if (baseUrl.protocol !== "https:" && process.env.NODE_ENV === "production") {
      return NextResponse.json({
        configured: false,
        online: false,
        message: "The BRASSAY worker must use a private HTTPS address."
      });
    }
    healthUrl = new URL("/health", baseUrl);
  } catch {
    return NextResponse.json({
      configured: false,
      online: false,
      message: "BRASSAY_ENGINE_URL is not a valid URL."
    });
  }

  try {
    const response = await fetch(healthUrl, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000)
    });

    if (!response.ok) {
      return NextResponse.json({
        configured: true,
        online: false,
        message: "The BRASSAY worker did not pass its health check."
      });
    }

    const health: unknown = await response.json();
    const data = health && typeof health === "object" ? health as Record<string, unknown> : {};
    const healthy = (data.status === "ok" || data.status === "healthy") && data.generation_ready === true;
    if (!healthy) {
      return NextResponse.json({
        configured: true,
        online: false,
        message: "The worker is reachable, but its local video model is not ready yet."
      });
    }

    return NextResponse.json({
      configured: true,
      online: true,
      message: "BRASSAY worker is reachable.",
      model: typeof data.model === "string" ? data.model : null,
      version: typeof data.version === "string" ? data.version : null
    });
  } catch {
    return NextResponse.json({
      configured: true,
      online: false,
      message: "BRASSAY worker is unreachable or timed out."
    });
  }
}
