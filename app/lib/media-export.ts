export type RecordingFormat = { mimeType: string; extension: "mp4" | "webm" };

export function getSupportedRecordingFormat(): RecordingFormat | null {
  if (typeof MediaRecorder === "undefined") return null;

  // Prefer a real MP4 container when this browser exposes a compatible encoder.
  // Keep WebM as a truthful fallback for browsers such as Chrome builds that
  // do not offer MP4 recording through MediaRecorder.
  const candidates: RecordingFormat[] = [
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/mp4;codecs=avc1", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp9", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" }
  ];

  return candidates.find(({ mimeType }) => MediaRecorder.isTypeSupported(mimeType)) ?? null;
}
