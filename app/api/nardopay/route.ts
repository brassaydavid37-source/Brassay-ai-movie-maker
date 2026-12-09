import { NextResponse } from "next/server";
import { getCustomerFromRequest, isBrassayOwner } from "@/lib/customer-auth";

export const runtime = "nodejs";
const NARDO_BASE = "https://mczqwqsvumfsneoknlep.supabase.co/functions/v1";

export async function POST(request: Request) {
  const { admin, user } = await getCustomerFromRequest(request);
  if (!user || !admin || !user.email) return NextResponse.json({ error: "Create a customer account or sign in before buying credits." }, { status: 401 });
  if (isBrassayOwner(user.email)) return NextResponse.json({ error: "The studio owner account is exempt from customer credit purchases." }, { status: 403 });

  const apiKey = process.env.NARDOPAY_API_KEY;
  const amount = Number(process.env.NARDOPAY_CREDIT_AMOUNT || "230");
  if (!apiKey) return NextResponse.json({ error: "NardoPay is not fully configured. The studio owner must add NARDOPAY_API_KEY in Vercel." }, { status: 503 });
  if (!Number.isFinite(amount) || amount !== 230) return NextResponse.json({ error: "The BRASSAY package is fixed at NLe 230. Configure NARDOPAY_CREDIT_AMOUNT=230." }, { status: 503 });

  const origin = new URL(request.url).origin;
  const { data: order, error: orderError } = await admin.from("brassay_credit_orders")
    .insert({ user_id: user.id, amount: 230, credits: 1000, status: "pending" })
    .select("id")
    .single();
  if (orderError || !order) {
    console.error("Could not create BRASSAY credit order:", orderError?.message);
    return NextResponse.json({ error: "Could not start your credit order. Please try again." }, { status: 503 });
  }

  try {
    const linkResponse = await fetch(`${NARDO_BASE}/create-payment-link-api`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        link_type: "payment",
        product_name: "BRASSAY AI MOVIE MAKER — 1,000 Credits",
        amount: 230,
        amount_mode: "fixed",
        description: "1,000 BRASSAY AI MOVIE MAKER credits",
        metadata: { product: "brassay-ai-movie-maker", package: "1000-credits", order_id: order.id, user_id: user.id }
      }),
      cache: "no-store"
    });
    const linkData = await linkResponse.json();
    if (!linkResponse.ok || !linkData?.link_code) throw new Error(linkData?.message || linkData?.error || "NardoPay could not create a payment link.");

    const sessionResponse = await fetch(`${NARDO_BASE}/create-checkout-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        link_code: linkData.link_code,
        customer: { email: user.email },
        client_reference_id: order.id,
        metadata: { product: "brassay-ai-movie-maker", order_id: order.id, user_id: user.id },
        success_url: `${origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/?payment=cancelled`,
        expires_in_minutes: 1440
      }),
      cache: "no-store"
    });
    const sessionData = await sessionResponse.json();
    if (!sessionResponse.ok || !sessionData?.id || !sessionData?.url) throw new Error(sessionData?.message || sessionData?.error || "NardoPay could not create a checkout session.");

    const { error: updateError } = await admin.from("brassay_credit_orders")
      .update({ checkout_session_id: sessionData.id })
      .eq("id", order.id)
      .eq("user_id", user.id);
    if (updateError) throw new Error("Could not save the secure checkout reference.");

    return NextResponse.json({ url: sessionData.url });
  } catch (error) {
    await admin.from("brassay_credit_orders").update({ status: "cancelled" }).eq("id", order.id);
    console.error("BRASSAY NardoPay checkout setup failed:", error);
    return NextResponse.json({ error: "Could not start NardoPay checkout. No credits have been charged or added." }, { status: 502 });
  }
}
