export type BrassayUser = { id: string; email?: string };

/** Verify a Supabase access token on the server. Never trust client-supplied user IDs. */
export async function verifyBrassayUser(request: Request): Promise<BrassayUser | null> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !supabaseUrl || !publishableKey) return null;

  try {
    const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
      headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) return null;
    const user = await response.json();
    if (typeof user?.id !== "string" || !user.id) return null;
    return { id: user.id, email: typeof user.email === "string" ? user.email : undefined };
  } catch {
    return null;
  }
}
