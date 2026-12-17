export type RecordingFormat = { mimeType: string; extension: "mp4" | "webm" };

const RECORDING_FORMATS: RecordingFormat[] = [
  { mimeType: "video/mp4;codecs=avc1.42E01E", extension: "mp4" },
  { mimeType: "video/mp4", extension: "mp4" },
  { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
  { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
  { mimeType: "video/webm;codecs=vp9", extension: "webm" },
  { mimeType: "video/webm;codecs=vp8", extension: "webm" },
  { mimeType: "video/webm", extension: "webm" }
];

export type RecordingSession = { recorder: MediaRecorder; format: RecordingFormat };

/**
 * Try constructing the recorder, not only checking isTypeSupported().
 * Some mobile browsers report a format as supported but reject its options
 * when MediaRecorder is actually created. In that case, try the next format.
 */
export function createSupportedMediaRecorder(
  stream: MediaStream,
  options: Omit<MediaRecorderOptions, "mimeType"> = {}
): RecordingSession | null {
  if (typeof MediaRecorder === "undefined") return null;

  for (const format of RECORDING_FORMATS) {
    try {
      if (!MediaRecorder.isTypeSupported(format.mimeType)) continue;
      const recorder = new MediaRecorder(stream, { ...options, mimeType: format.mimeType });
      return { recorder, format };
    } catch {
      // Try the next browser-supported container/codec combination.
    }
  }
  return null;
}

export function getSupportedRecordingFormat(): RecordingFormat | null {
  if (typeof MediaRecorder === "undefined") return null;
  return RECORDING_FORMATS.find(({ mimeType }) => {
    try { return MediaRecorder.isTypeSupported(mimeType); }
    catch { return false; }
  }) ?? null;
}
