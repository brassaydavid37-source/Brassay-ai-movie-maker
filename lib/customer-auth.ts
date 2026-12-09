import { createClient } from "@supabase/supabase-js";

export function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export async function getCustomerFromRequest(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  const admin = getAdminSupabase();
  if (!token || !admin) return { admin, user: null };
  const { data, error } = await admin.auth.getUser(token);
  return { admin, user: error ? null : data.user };
}

export function isBrassayOwner(email?: string | null) {
  const ownerEmail = process.env.BRASSAY_OWNER_EMAIL?.trim().toLowerCase();
  return Boolean(ownerEmail && email?.trim().toLowerCase() === ownerEmail);
}
