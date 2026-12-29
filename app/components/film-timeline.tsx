"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  getActiveScene, getCameraTransform, getMouthOpenness, scheduleAudioTimeline,
  type BrassayAudioClip, type BrassayTimelineScene
} from "@/app/lib/brassay-sync-engine";

type StoryScene = { title?: string; description?: string; prompt?: string };
type Props = { movieTitle: string; scenes: StoryScene[] };

const TRACKS = ["dialogue", "music", "ambience"] as const;

export default function FilmTimeline({ movieTitle, scenes: storyScenes }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const clipsRef = useRef<BrassayAudioClip[]>([]);
  const stopAudioRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number>(0);
  const startedAtRef = useRef(0);
  const offsetRef = useRef(0);
  const playingRef = useRef(false);
  const [clips, setClips] = useState<BrassayAudioClip[]>([]);
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [camera, setCamera] = useState<BrassayTimelineScene["camera"]>("push-in");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Import dialogue, music and ambience. All tracks share one playback clock.");
  const [error, setError] = useState("");

  const filmScenes = useMemo<BrassayTimelineScene[]>(() => {
    const source = storyScenes.length ? storyScenes : [{ title: "Opening scene", description: "Your film begins." }];
    return source.map((scene, index) => ({
      id: String(index + 1),
      title: scene.title || `Scene ${index + 1}`,
      description: scene.description || scene.prompt || "",
      startSeconds: index * 12,
      durationSeconds: 12,
      camera,
      dialogueText: ""
    }));
  }, [storyScenes, camera]);
  const duration = Math.max(12, filmScenes.length * 12, ...clips.map(clip => clip.startSeconds + clip.durationSeconds));

  useEffect(() => { clipsRef.current = clips; }, [clips]);
  useEffect(() => {
    return () => {
      playingRef.current = false;
      stopAudioRef.current?.();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioContextRef.current?.close();
      clips.forEach(clip => { /* AudioBuffers are released with the context. */ void clip; });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addAudioFiles(kind: BrassayAudioClip["kind"], files: FileList | null) {
    if (!files?.length) return;
    setError("");
    try {
      const Context = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) throw new Error("This browser does not support audio timeline playback.");
      const context = audioContextRef.current || new Context();
      audioContextRef.current = context;
      const additions: BrassayAudioClip[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("audio/")) continue;
        const buffer = await context.decodeAudioData(await file.arrayBuffer());
        additions.push({
          id: crypto.randomUUID(), kind, name: file.name,
          startSeconds: kind === "dialogue" ? 0 : 0,
          durationSeconds: buffer.duration, gain: kind === "dialogue" ? 1 : kind === "music" ? 0.22 : 0.35,
          buffer
        });
      }
      setClips(old => [...old, ...additions]);
      setMessage(`Added ${additions.length} ${kind} audio track(s). Drag-free start offsets can be adjusted below.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read that audio file.");
    }
  }

  function updateClip(id: string, patch: Partial<BrassayAudioClip>) {
    setClips(old => old.map(clip => clip.id === id ? { ...clip, ...patch } : clip));
  }

  function stop() {
    playingRef.current = false;
    setPlaying(false);
    stopAudioRef.current?.();
    stopAudioRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }

  async function start(from = playhead) {
    const context = audioContextRef.current;
    if (!context) { setError("Import at least one audio track before playback."); return; }
    await context.resume();
    stopAudioRef.current?.();
    offsetRef.current = from;
    startedAtRef.current = context.currentTime;
    playingRef.current = true;
    setPlaying(true);
    const master = context.createGain();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    analyserRef.current = analyser;
    master.connect(analyser);
    analyser.connect(context.destination);
    stopAudioRef.current = scheduleAudioTimeline(context, clipsRef.current, master, context.currentTime + 0.08, from);
    const tick = () => {
      if (!playingRef.current) return;
      const now = context.currentTime;
      const time = offsetRef.current + (now - startedAtRef.current);
      setPlayhead(Math.min(duration, time));
      drawFrame(time);
      if (time >= duration) { stop(); setPlayhead(0); return; }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function drawFrame(time: number) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const w = canvas.width, h = canvas.height;
    const scene = getActiveScene(filmScenes, time) || filmScenes[filmScenes.length - 1];
    const progress = Math.max(0, Math.min(1, (time - scene.startSeconds) / scene.durationSeconds));
    const transform = getCameraTransform(scene.camera, progress);
    const samples = new Uint8Array(analyserRef.current?.fftSize || 512);
    const mouth = analyserRef.current ? getMouthOpenness(analyserRef.current, samples) : 0;
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#091629"); gradient.addColorStop(.55, "#26314f"); gradient.addColorStop(1, "#090d18");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2 + transform.x, h / 2 + transform.y);
    ctx.scale(transform.scale, transform.scale);
    const glow = ctx.createRadialGradient(0, -20, 5, 0, -20, 360);
    glow.addColorStop(0, "rgba(114,91,180,.38)"); glow.addColorStop(1, "rgba(114,91,180,0)");
    ctx.fillStyle = glow; ctx.fillRect(-w, -h, w * 2, h * 2);
    // Stylized blocking/animatic actor. Neural human animation is a separate model capability.
    ctx.fillStyle = "#17243a"; ctx.beginPath(); ctx.ellipse(0, 180, 150, 205, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c99575"; ctx.beginPath(); ctx.ellipse(0, -65, 93, 112, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1a1720"; ctx.beginPath(); ctx.arc(0, -112, 94, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#211b20"; ctx.beginPath(); ctx.ellipse(-34, -63, 8, 5, 0, 0, Math.PI * 2); ctx.ellipse(34, -63, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6d292e"; ctx.beginPath(); ctx.ellipse(0, 3, 18, 3 + mouth * 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(0,0,0,.46)"; ctx.fillRect(0, h - 112, w, 112);
    ctx.fillStyle = "#c4b5fd"; ctx.font = "bold 20px Arial"; ctx.fillText(`SCENE ${scene.id}  ·  ${scene.title}`, 52, h - 70);
    ctx.fillStyle = "#fff"; ctx.font = "17px Arial";
    const caption = scene.description.slice(0, 110);
    ctx.fillText(caption, 52, h - 38);
    ctx.fillStyle = "rgba(255,255,255,.2)"; ctx.fillRect(0, h - 8, w, 8);
    ctx.fillStyle = "#a78bfa"; ctx.fillRect(0, h - 8, w * Math.min(1, time / duration), 8);
  }

  async function exportFilm() {
    const canvas = canvasRef.current;
    const context = audioContextRef.current;
    if (!canvas || !context || !clips.length) { setError("Add audio tracks before exporting the synchronized preview."); return; }
    const supported = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
    if (!supported) { setError("This browser cannot record the combined canvas and audio. Try Chrome."); return; }
    setBusy(true); setError("");
    try {
      stop();
      await context.resume();
      const destination = context.createMediaStreamDestination();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      destination.connect(analyser);
      const stream = canvas.captureStream(24);
      destination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
      const recorder = new MediaRecorder(stream, { mimeType: supported });
      const parts: BlobPart[] = [];
      recorder.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
      const finished = new Promise<Blob>((resolve, reject) => {
        recorder.onerror = () => reject(new Error("The browser could not finish the movie export."));
        recorder.onstop = () => resolve(new Blob(parts, { type: supported }));
      });
      analyserRef.current = analyser;
      recorder.start(500);
      const startAt = context.currentTime + 0.12;
      const cancel = scheduleAudioTimeline(context, clips, destination, startAt, 0);
      const draw = () => {
        const time = context.currentTime - startAt;
        drawFrame(Math.max(0, time));
        if (time < duration) requestAnimationFrame(draw);
        else recorder.stop();
      };
      requestAnimationFrame(draw);
      const blob = await finished;
      cancel();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${movieTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "brassay-film"}-preview.webm`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      stream.getTracks().forEach(track => track.stop());
      setMessage("Synchronized animatic export is ready as WebM. MP4 conversion depends on a compatible encoder.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Export failed.");
    } finally { setBusy(false); }
  }

  return <section className="rounded-2xl border border-purple-800 bg-slate-950 p-5 sm:p-7 space-y-5">
    <div>
      <p className="text-xs font-bold tracking-[.25em] text-purple-300">BRASSAY · MASTER TIMELINE</p>
      <h2 className="mt-2 text-xl font-black">Synchronized film playback</h2>
      <p className="mt-1 text-sm text-slate-400">Dialogue, music and ambience are scheduled against one audio clock. Mouth movement follows the live dialogue signal during preview.</p>
    </div>
    <canvas ref={canvasRef} width={1280} height={720} className="w-full rounded-xl bg-black aspect-video" />
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={() => playing ? stop() : void start()} className="rounded-lg bg-purple-600 px-5 py-3 font-bold">{playing ? "Pause" : "Play synchronized film"}</button>
      <button onClick={() => { stop(); setPlayhead(0); drawFrame(0); }} className="rounded-lg border border-slate-700 px-4 py-3">Restart</button>
      <button onClick={exportFilm} disabled={busy || !clips.length} className="rounded-lg bg-emerald-700 px-4 py-3 font-bold disabled:opacity-50">{busy ? "Exporting..." : "Export synchronized preview"}</button>
    </div>
    <div className="space-y-2">
      <div className="flex justify-between text-xs text-slate-400"><span>Timeline playhead</span><span>{playhead.toFixed(1)}s / {duration.toFixed(1)}s</span></div>
      <input aria-label="Timeline position" type="range" min="0" max={duration} step=".1" value={playhead} onChange={event => { stop(); const next = Number(event.target.value); setPlayhead(next); drawFrame(next); }} className="w-full" />
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      {TRACKS.map(kind => <label key={kind} className="rounded-xl border border-slate-800 p-3 text-sm">
        <span className="block font-bold capitalize">{kind} track</span>
        <span className="mt-1 block text-xs text-slate-400">Import audio files</span>
        <input type="file" accept="audio/*" multiple onChange={event => void addAudioFiles(kind, event.target.files)} className="mt-2 block w-full text-xs" />
      </label>)}
    </div>
    <div className="space-y-3">
      {clips.map(clip => <div key={clip.id} className="grid gap-2 rounded-xl bg-slate-900 p-3 sm:grid-cols-[1fr_100px_100px_110px] sm:items-center">
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{clip.name}</p><p className="text-xs capitalize text-slate-400">{clip.kind} · {clip.durationSeconds.toFixed(1)}s</p></div>
        <label className="text-xs text-slate-400">Start (s)<input type="number" min="0" step=".1" value={clip.startSeconds} onChange={event => updateClip(clip.id, { startSeconds: Math.max(0, Number(event.target.value)) })} className="mt-1 w-full rounded bg-slate-800 p-2 text-white" /></label>
        <label className="text-xs text-slate-400">Volume<input type="number" min="0" max="2" step=".05" value={clip.gain} onChange={event => updateClip(clip.id, { gain: Math.max(0, Math.min(2, Number(event.target.value))) })} className="mt-1 w-full rounded bg-slate-800 p-2 text-white" /></label>
        <button onClick={() => setClips(old => old.filter(item => item.id !== clip.id))} className="rounded bg-red-950 px-3 py-2 text-xs text-red-200">Remove track</button>
      </div>)}
    </div>
    <label className="block text-sm text-slate-300">Camera movement
      <select value={camera} onChange={event => setCamera(event.target.value as BrassayTimelineScene["camera"])} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white">
        <option value="locked">Locked-off shot</option><option value="push-in">Slow cinematic push-in</option><option value="pull-out">Slow pull-out</option><option value="pan-left">Pan left</option><option value="pan-right">Pan right</option><option value="tracking">Tracking movement</option><option value="orbit">Orbit movement</option>
      </select>
    </label>
    <p className="text-xs leading-5 text-amber-200/90">This adds a synchronized 2D animatic, not photorealistic actors. Accurate phoneme-level lip shapes, natural facial acting, full 3D camera work and neural live-action footage require trained animation/video models and compute that are not currently connected. Export here is WebM when supported; native MP4 is not guaranteed on Android.</p>
    {message && <p role="status" className="rounded-lg bg-emerald-950 p-3 text-sm text-emerald-200">{message}</p>}
    {error && <p role="alert" className="rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</p>}
  </section>;
}
