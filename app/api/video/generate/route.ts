import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: "BRASSAY no-paid-API mode is active. Its own video-rendering engine is not installed yet; import a video file instead." }, { status: 503 });
}
