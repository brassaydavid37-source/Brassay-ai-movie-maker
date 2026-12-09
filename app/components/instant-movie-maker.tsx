"use client";

import { useRef, useState } from "react";

type Scene = { title?: string; description?: string; prompt?: string };
type Props = { title: string; idea: string; genre: string; style: string; scenes: Scene[] };

function drawMovieFrame(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Scene, index: number, progress: number, title: string) {
  const palettes = [
    ["#07152f", "#285078"], ["#31152d", "#a34b3f"], ["#102b35", "#397a70"],
    ["#241b43", "#7955a5"], ["#351b16", "#c16b39"], ["#071c2a", "#3b7180"]
  ];
  const [top, bottom] = palettes[index % palettes.length];
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, top); bg.addColorStop(1, bottom);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  // Moving atmospheric lights and a cinematic horizon.
  const drift = progress * w * 0.35;
  for (let i = 0; i < 7; i++) {
    const x = ((i * 231 + drift) % (w + 180)) - 90;
    const y = 100 + (i % 3) * 115;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 125);
    glow.addColorStop(0, "rgba(255,220,170,0.22)");
    glow.addColorStop(1, "rgba(255,220,170,0)");
    ctx.fillStyle = glow; ctx.fillRect(x - 130, y - 130, 260, 260);
  }
  ctx.fillStyle = "rgba(4,8,18,0.42)";
  ctx.beginPath(); ctx.moveTo(0, h * .72);
  for (let x = 0; x <= w; x += 80) ctx.lineTo(x, h * (.62 + .08 * Math.sin(x * .012 + index)));
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();

  // A simple animated hero silhouette gives each scene visible motion.
  const heroX = w * (.48 + Math.sin(progress * Math.PI * 2) * .035);
  const heroY = h * .69 + Math.sin(progress * Math.PI * 2) * 8;
  ctx.fillStyle = "rgba(5,8,16,0.95)";
  ctx.beginPath(); ctx.arc(heroX, heroY - 128, 31, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(heroX - 32, heroY - 94); ctx.lineTo(heroX + 34, heroY - 94);
  ctx.lineTo(heroX + 48, heroY + 12); ctx.lineTo(heroX - 47, heroY + 12); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(heroX - 24, heroY - 80); ctx.lineTo(heroX - 94, heroY + 4); ctx.lineTo(heroX - 77, heroY + 13); ctx.lineTo(heroX - 8, heroY - 45); ctx.fill();
  ctx.beginPath(); ctx.moveTo(heroX + 24, heroY - 80); ctx.lineTo(heroX + 93, heroY - 4); ctx.lineTo(heroX + 78, heroY + 9); ctx.lineTo(heroX + 8, heroY - 43); ctx.fill();
  ctx.fillRect(heroX - 34, heroY + 4, 26, 88); ctx.fillRect(heroX + 8, heroY + 4, 26, 88);

  // Cinematic title and scene captions.
  ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(58, 48, w - 116, 132);
  ctx.fillStyle = "#f7e9c8"; ctx.font = "bold 19px Arial"; ctx.fillText("BRASSAY STUDIOS  •  ORIGINAL MOTION PICTURE", 86, 86);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 42px Arial";
  const heading = (scene.title || `Scene ${index + 1}`).slice(0, 48);
  ctx.fillText(heading, 86, 139);
  ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.font = "22px Arial";
  const line = (scene.description || title).replace(/\s+/g, " ");
  ctx.fillText(line.slice(0, 90), 86, h - 64);
  ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "16px Arial";
  ctx.fillText(`CHAPTER 0${index + 1}   •   ${String(Math.floor(progress * 100)).padStart(2, "0")}%`, 86, h - 28);
}

export default function InstantMovieMaker({ title, idea, genre, style, scenes }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function renderMovie() {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      setError("Your browser does not support video recording. Open BRASSAY in the latest Chrome browser on Android.");
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) { setError("This phone could not start the movie renderer."); return; }
    const usableScenes = scenes.length ? scenes : [{ title: "The Beginning", description: idea }];
    const sceneDuration = 5000;
    const fps = 24;
    const stream = canvas.captureStream(fps);
    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) { stream.getTracks().forEach(track => track.stop()); setError("WebM recording is not supported by this browser."); return; }
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_000_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => { setError("Movie recording failed. Try again with fewer scenes."); setBusy(false); stream.getTracks().forEach(track => track.stop()); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "brassay-first-cut.webm"; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      stream.getTracks().forEach(track => track.stop());
      setBusy(false); setStatus("Your first-cut movie video has been created and downloaded. It is a 30-second animated motion-picture draft.");
    };
    setBusy(true); setError(""); setStatus("Rendering your movie locally on this phone. Keep this page open.");
    recorder.start(500);
    const start = performance.now();
    const total = usableScenes.length * sceneDuration;
    const frame = (now: number) => {
      const elapsed = now - start;
      const sceneIndex = Math.min(Math.floor(elapsed / sceneDuration), usableScenes.length - 1);
      const progress = (elapsed % sceneDuration) / sceneDuration;
      drawMovieFrame(ctx, canvas.width, canvas.height, usableScenes[sceneIndex], sceneIndex, progress, title);
      if (elapsed >= total) { recorder.stop(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  return <section className="mt-8 rounded-2xl border border-emerald-700 bg-slate-900 p-5 sm:p-7">
    <p className="text-xs font-bold tracking-[0.25em] text-emerald-300">BRASSAY LOCAL MOVIE ENGINE • NO AI API</p>
    <h2 className="mt-2 text-2xl font-black">Create an actual movie video</h2>
    <p className="mt-2 text-sm leading-6 text-slate-300">BRASSAY renders an animated 30-second first cut directly in your browser and saves it as a video file. No RunPod, OpenAI, paid generation API or cloud GPU is used. This first version is a motion-graphic animatic, not photorealistic AI-generated footage.</p>
    <canvas ref={canvasRef} width={1280} height={720} className="mt-5 aspect-video w-full rounded-xl border border-slate-700 bg-slate-950" />
    <button onClick={renderMovie} disabled={busy || !idea.trim()} className="mt-4 w-full rounded-xl bg-emerald-600 px-5 py-4 font-bold text-white disabled:opacity-50">{busy ? "Rendering your movie on this phone…" : "CREATE AND DOWNLOAD MOVIE VIDEO"}</button>
    {status && <p role="status" className="mt-3 rounded-lg bg-emerald-950 p-3 text-sm text-emerald-200">{status}</p>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</p>}
    <p className="mt-3 text-xs text-slate-500">Output: 1280 × 720 WebM • approximately 30 seconds for six scenes • rendering uses your phone's browser and may take time.</p>
  </section>;
}
