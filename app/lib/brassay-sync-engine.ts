/**
 * BRASSAY synchronized film timeline primitives.
 * Audio is the master clock: picture animation reads the same AudioContext time
 * used to schedule dialogue, music and ambience. This avoids independent timers
 * drifting apart during preview and recording.
 */

export type BrassayTrackKind = "dialogue" | "music" | "ambience";
export type BrassayAudioClip = {
  id: string;
  kind: BrassayTrackKind;
  name: string;
  startSeconds: number;
  durationSeconds: number;
  gain: number;
  buffer: AudioBuffer;
};
export type BrassayTimelineScene = {
  id: string;
  title: string;
  description: string;
  startSeconds: number;
  durationSeconds: number;
  camera: "locked" | "push-in" | "pull-out" | "pan-left" | "pan-right" | "tracking" | "orbit";
  dialogueText?: string;
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function easeInOutCubic(value: number) {
  const t = clamp(value, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function getCameraTransform(
  camera: BrassayTimelineScene["camera"],
  progress: number
) {
  const t = easeInOutCubic(progress);
  switch (camera) {
    case "push-in": return { scale: 1 + 0.16 * t, x: 0, y: 0 };
    case "pull-out": return { scale: 1.16 - 0.16 * t, x: 0, y: 0 };
    case "pan-left": return { scale: 1.08, x: 70 * t, y: 0 };
    case "pan-right": return { scale: 1.08, x: -70 * t, y: 0 };
    case "tracking": return { scale: 1.12, x: Math.sin(t * Math.PI * 2) * 28, y: 0 };
    case "orbit": return { scale: 1.08 + 0.04 * Math.sin(t * Math.PI), x: Math.sin(t * Math.PI * 2) * 36, y: Math.cos(t * Math.PI * 2) * 12 };
    default: return { scale: 1, x: 0, y: 0 };
  }
}

/** Converts the current audio analyser level into a stable mouth-open amount. */
export function getMouthOpenness(analyser: AnalyserNode, samples: Uint8Array) {
  analyser.getByteTimeDomainData(samples);
  let energy = 0;
  for (let i = 0; i < samples.length; i++) {
    const sample = (samples[i] - 128) / 128;
    energy += sample * sample;
  }
  const rms = Math.sqrt(energy / Math.max(1, samples.length));
  return clamp((rms - 0.012) * 8.5, 0, 1);
}

/** Selects the scene active at a shared timeline time. */
export function getActiveScene(scenes: BrassayTimelineScene[], timeSeconds: number) {
  return scenes.find(scene =>
    timeSeconds >= scene.startSeconds &&
    timeSeconds < scene.startSeconds + scene.durationSeconds
  ) ?? null;
}

/**
 * Schedule every audio clip against one AudioContext clock. Returns a stop
 * function so pause/seek can cancel all sources before rescheduling.
 */
export function scheduleAudioTimeline(
  context: AudioContext,
  clips: BrassayAudioClip[],
  destination: AudioNode,
  timelineStartSeconds: number,
  offsetSeconds: number
) {
  const sources: AudioBufferSourceNode[] = [];
  for (const clip of clips) {
    const clipEnd = clip.startSeconds + clip.durationSeconds;
    if (clipEnd <= offsetSeconds) continue;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = clip.buffer;
    gain.gain.value = clamp(clip.gain, 0, 2);
    source.connect(gain);
    gain.connect(destination);
    const when = timelineStartSeconds + Math.max(0, clip.startSeconds - offsetSeconds);
    const bufferOffset = Math.max(0, offsetSeconds - clip.startSeconds);
    const duration = Math.max(0, clip.durationSeconds - bufferOffset);
    source.start(when, bufferOffset, duration);
    sources.push(source);
  }
  return () => sources.forEach(source => {
    try { source.stop(); } catch { /* already ended */ }
    source.disconnect();
  });
}
