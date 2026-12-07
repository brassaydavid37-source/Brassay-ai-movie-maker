import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const ownerEmail = process.env.BRASSAY_OWNER_EMAIL?.trim().toLowerCase();

  if (!token || !supabaseUrl || !publishableKey || !ownerEmail) {
    return NextResponse.json({ authenticated: false, isOwner: false }, { status: 401 });
  }

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${token}`
      },
      cache: "no-store"
    });

    if (!response.ok) {
      return NextResponse.json({ authenticated: false, isOwner: false }, { status: 401 });
    }

    const user = await response.json();
    const email = String(user.email || "").trim().toLowerCase();
    const isOwner = Boolean(email && email === ownerEmail);

    return NextResponse.json({
      authenticated: true,
      isOwner,
      email: isOwner ? email : undefined,
      ownerCredits: isOwner ? "unlimited" : undefined
    });
  } catch {
    return NextResponse.json({ authenticated: false, isOwner: false }, { status: 502 });
  }
}
