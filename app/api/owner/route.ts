import { NextResponse } from "next/server";

/**
 * Verifies the caller's Supabase access token with Supabase Auth.
 * Never trusts an email supplied in the request body or a client-side flag.
 */
export async function GET(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const ownerEmail = process.env.BRASSAY_OWNER_EMAIL?.trim().toLowerCase();
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";

  if (!supabaseUrl || !anonKey || !ownerEmail) {
    return NextResponse.json(
      { error: "Owner authentication is not fully configured. Set the Supabase anon key and owner email in Vercel." },
      { status: 503 }
    );
  }

  if (!token) {
    return NextResponse.json({ isOwner: false, authenticated: false }, { status: 401 });
  }

  try {
    const response = await fetch(new URL("/auth/v1/user", supabaseUrl), {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ isOwner: false, authenticated: false }, { status: 401 });
    }

    const user = await response.json();
    const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
    const isOwner = Boolean(user.id && email && email === ownerEmail);

    return NextResponse.json({
      authenticated: true,
      isOwner,
      role: isOwner ? "owner" : "customer",
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Owner verification failed:", error);
    return NextResponse.json({ error: "Could not verify the signed-in account." }, { status: 502 });
  }
}
