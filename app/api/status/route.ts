import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  // Report configuration presence only. Never return secret values to the browser.
  const configured = {
    openai: Boolean(process.env.OPENAI_API_KEY),
    supabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    supabasePublicKey: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY
    ),
    ownerEmail: Boolean(process.env.BRASSAY_OWNER_EMAIL),
    runpodApiKey: Boolean(process.env.RUNPOD_API_KEY),
    runpodEndpointId: Boolean(process.env.RUNPOD_ENDPOINT_ID),
    nardopayApiKey: Boolean(process.env.NARDOPAY_API_KEY),
  };

  return NextResponse.json(
    {
      app: "BRASSAY AI MOVIE MAKER",
      configured,
      capabilities: {
        storyAndPromptGeneration: configured.openai,
        characterVoiceGeneration: configured.openai,
        ownerVerification: configured.supabaseUrl && configured.supabasePublicKey && configured.ownerEmail,
        directVideoGeneration: configured.runpodApiKey && configured.runpodEndpointId,
        customerCheckout: configured.nardopayApiKey,
      },
      note: "This endpoint reports configuration only. It does not test provider billing, API quota, model availability, or job completion.",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
