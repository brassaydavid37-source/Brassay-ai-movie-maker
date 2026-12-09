import { NextResponse } from "next/server";
import { getCustomerFromRequest, isBrassayOwner } from "@/lib/customer-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { admin, user } = await getCustomerFromRequest(request);
  if (!user || !admin) return NextResponse.json({ error: "Please sign in to view your credits." }, { status: 401 });
  if (isBrassayOwner(user.email)) return NextResponse.json({ owner: true, exempt: true, balance: null });

  const { data, error } = await admin.from("brassay_credit_wallets").select("balance").eq("user_id", user.id).maybeSingle();
  if (error) {
    console.error("Credit balance lookup failed:", error.message);
    return NextResponse.json({ error: "Credit wallet is not ready. The studio must finish the Supabase setup." }, { status: 503 });
  }
  return NextResponse.json({ owner: false, exempt: false, balance: data?.balance ?? 0 });
}
