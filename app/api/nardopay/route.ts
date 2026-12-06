import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const apiKey = process.env.NARDOPAY_API_KEY;
  const amount = Number(process.env.NARDOPAY_CREDIT_AMOUNT);

  if (!apiKey) {
    return NextResponse.json(
      { error: "NARDOPAY_API_KEY is not configured in Vercel." },
      { status: 503 }
    );
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "NARDOPAY_CREDIT_AMOUNT must be set to the exact package price in your NardoPay account currency." },
      { status: 503 }
    );
  }

  try {
    const origin = new URL(request.url).origin;
    const response = await fetch(
      "https://mczqwqsvumfsneoknlep.supabase.co/functions/v1/create-payment-link-api",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          link_type: "payment",
          product_name: "BRASSAY AI MOVIE MAKER Credits",
          amount,
          amount_mode: "fixed",
          description: "Credit package for BRASSAY AI MOVIE MAKER",
          redirect_url: origin,
          metadata: {
            product: "brassay-ai-movie-maker",
            package: "credits",
          },
        }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok || !data?.url) {
      return NextResponse.json(
        { error: data?.message || data?.error || "NardoPay could not create the checkout link." },
        { status: response.status || 502 }
      );
    }

    return NextResponse.json({ url: data.url });
  } catch (error) {
    console.error("NardoPay link creation failed:", error);
    return NextResponse.json(
      { error: "Unable to contact NardoPay. Please try again." },
      { status: 502 }
    );
  }
}
