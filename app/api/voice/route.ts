import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: "BRASSAY no-paid-API mode is active. Built-in local voice synthesis is not installed yet; import an audio file instead." }, { status: 503 });
}
