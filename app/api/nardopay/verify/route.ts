import { NextResponse } from "next/server";
import { getCustomerFromRequest, isBrassayOwner } from "@/lib/customer-auth";

export const runtime = "nodejs";

const NARDO_BASE = "https://mczqwqsvumfsneoknlep.supabase.co/functions/v1";

export async function POST(request: Request) {
  const { admin, user } = await getCustomerFromRequest(request);
  if (!user || !admin) return NextResponse.json({ error: "Please sign in again to verify your payment." }, { status: 401 });
  if (isBrassayOwner(user.email)) return NextResponse.json({ error: "Owner accounts do not use customer credits." }, { status: 403 });

  const apiKey = process.env.NARDOPAY_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "NardoPay verification is not configured." }, { status: 503 });

  let sessionId = "";
  try {
    const body = await request.json();
    sessionId = String(body.order_id || "").trim();
  } catch { /* handled below */ }
  if (!sessionId || sessionId.length > 200) return NextResponse.json({ error: "Missing order reference." }, { status: 400 });

  const { data: order, error: orderError } = await admin.from("brassay_credit_orders")
    .select("id,credits,status,transaction_id")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (orderError || !order) return NextResponse.json({ error: "This checkout does not belong to your account." }, { status: 404 });
  if (order.status === "paid") return NextResponse.json({ paid: true, credits: order.credits, alreadyApplied: true });
  const { data: orderSession, error: sessionLookupError } = await admin.from("brassay_credit_orders").select("checkout_session_id").eq("id", order.id).single();
  if (sessionLookupError || !orderSession?.checkout_session_id) return NextResponse.json({ error: "Checkout session is not saved for this order yet." }, { status: 409 });
  const checkoutSessionId = orderSession.checkout_session_id;

  try {
    const response = await fetch(`${NARDO_BASE}/create-checkout-session?id=${encodeURIComponent(checkoutSessionId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store"
    });
    const session = await response.json();
    if (!response.ok) throw new Error(session?.message || session?.error || "NardoPay could not verify this checkout.");
    const transactionId = String(session?.transaction_id || "").trim();
    if (!transactionId) return NextResponse.json({ paid: false, message: "Payment has not been confirmed by NardoPay yet. Your credits have not been added." });

    const { data: fulfilled, error: fulfillError } = await admin.rpc("brassay_fulfill_credit_order", {
      p_checkout_session_id: checkoutSessionId,
      p_transaction_id: transactionId
    });
    if (fulfillError || fulfilled !== true) throw new Error("Payment was found, but the credit ledger could not be updated. Contact BRASSAY support before paying again.");
    return NextResponse.json({ paid: true, credits: order.credits, alreadyApplied: false });
  } catch (error) {
    console.error("BRASSAY payment verification failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Payment verification failed." }, { status: 502 });
  }
}
