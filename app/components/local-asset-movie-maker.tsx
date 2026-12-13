"use client";

import { useEffect, useRef, useState } from "react";

type Scene = { title?: string; description?: string };
type Asset = { id: string; name: string; url: string; title: string; caption: string; seconds: number };
type Props = { title: string; scenes: Scene[] };

const WIDTH = 960;
const HEIGHT = 540;
const TRANSITION_SECONDS = 0.75;

function drawImageLayer(ctx: CanvasRenderingContext2D, image: HTMLImageElement, index: number, progress: number, alpha = 1) {
  const scale = 1.06 + progress * 0.09;
  const imageRatio = image.width / image.height;
  const canvasRatio = WIDTH / HEIGHT;
  let baseWidth = WIDTH;
  let baseHeight = HEIGHT;
  if (imageRatio > canvasRatio) baseWidth = HEIGHT * imageRatio;
  else baseHeight = WIDTH / imageRatio;
  const drawWidth = baseWidth * scale;
  const drawHeight = baseHeight * scale;
  const drift = Math.sin(progress * Math.PI) * 22;
  const direction = index % 2 === 0 ? 1 : -1;
  const x = (WIDTH - drawWidth) / 2 + direction * drift;
  const y = (HEIGHT - drawHeight) / 2 - direction * drift * 0.3;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(image, x, y, drawWidth, drawHeight);
  ctx.restore();
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  images: HTMLImageElement[],
  assets: Asset[],
  index: number,
  progress: number,
  movieTitle: string
) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawImageLayer(ctx, images[index], index, progress, 1);

  // Cross-dissolve into the next shot instead of cutting to black.
  const transitionStart = 1 - TRANSITION_SECONDS / Math.max(assets[index].seconds, 1);
  if (index < images.length - 1 && progress > transitionStart) {
    const blend = Math.min(1, (progress - transitionStart) / (1 - transitionStart));
    drawImageLayer(ctx, images[index + 1], index + 1, blend * 0.18, blend);
  }

  const shade = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  shade.addColorStop(0, "rgba(0,0,0,0.16)");
  shade.addColorStop(0.48, "rgba(0,0,0,0.02)");
  shade.addColorStop(1, "rgba(0,0,0,0.78)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const heading = (assets[index].title || `Shot ${index + 1}`).slice(0, 56);
  const caption = (assets[index].caption || movieTitle).replace(/\\s+/g, " ").slice(0, 110);
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "bold 15px Arial";
  ctx.fillText("BRASSAY STUDIOS  •  ORIGINAL MOTION PICTURE", 48, 44);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px Arial";
  ctx.fillText(heading, 48, HEIGHT - 104);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "20px Arial";
  ctx.fillText(caption, 50, HEIGHT - 62);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "14px Arial";
  ctx.fillText(`SCENE ${String(index + 1).padStart(2, "0")} / ${String(assets.length).padStart(2, "0")}`, WIDTH - 210, 44);

  const fadeIn = Math.min(1, progress * 7);
  if (fadeIn < 1) {
    ctx.fillStyle = `rgba(0,0,0,${1 - fadeIn})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

export default function LocalAssetMovieMaker({ title, scenes }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const assetsRef = useRef<Asset[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    assetsRef.current = assets;
  }, [assets]);

  useEffect(() => () => {
    assetsRef.current.forEach(asset => URL.revokeObjectURL(asset.url));
  }, []);

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const accepted = Array.from(fileList).filter(file => file.type.startsWith("image/"));
    const remaining = Math.max(0, 8 - assets.length);
    const chosen = accepted.slice(0, remaining);
    if (!chosen.length) {
      setError(assets.length >= 8 ? "The local cut supports up to 8 images." : "Choose image files such as JPG, PNG or WebP.");
      return;
    }
    const next = chosen.map((file, offset) => {
      const scene = scenes[assets.length + offset];
      return {
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
        name: file.name,
        url: URL.createObjectURL(file),
        title: scene?.title || `Scene ${assets.length + offset + 1}`,
        caption: scene?.description || title,
        seconds: 4
      };
    });
    setAssets(current => [...current, ...next]);
    setError("");
    setStatus(`${next.length} image(s) added. Edit each scene and move shots into your preferred story order.`);
    if (inputRef.current) inputRef.current.value = "";
  }

  function updateAsset(id: string, changes: Partial<Pick<Asset, "title" | "caption" | "seconds">>) {
    setAssets(current => current.map(asset => asset.id === id ? { ...asset, ...changes } : asset));
  }

  function moveAsset(index: number, direction: -1 | 1) {
    setAssets(current => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeAsset(id: string) {
    setAssets(current => {
      const removed = current.find(asset => asset.id === id);
      if (removed) URL.revokeObjectURL(removed.url);
      return current.filter(asset => asset.id !== id);
    });
  }

  async function renderMovie() {
    const canvas = canvasRef.current;
    const currentAssets = assetsRef.current;
    if (!canvas || busy || !currentAssets.length) return;
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      setError("This browser cannot record video. Try the latest Chrome on Android.");
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("The phone could not start the local renderer.");
      return;
    }

    setBusy(true);
    setError("");
    setStatus("Loading your scenes into the BRASSAY multi-scene renderer…");

    try {
      const images = await Promise.all(currentAssets.map(asset => new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Could not load ${asset.name}`));
        image.src = asset.url;
      })));

      const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error("WebM recording is not supported in this browser.");
      const stream = canvas.captureStream(20);
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        stream.getTracks().forEach(track => track.stop());
        setBusy(false);
        setError("Video recording failed. Try using fewer or smaller images.");
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "brassay-multi-scene-film-cut.webm";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        stream.getTracks().forEach(track => track.stop());
        setBusy(false);
        const seconds = currentAssets.reduce((sum, asset) => sum + asset.seconds, 0);
        setStatus(`Your ${currentAssets.length}-scene film cut (${seconds} seconds) has been exported as WebM with camera motion, editable scene captions and cross-dissolve transitions. This uses your images; it is not AI-generated footage.`);
      };

      const durations = currentAssets.map(asset => asset.seconds * 1000);
      const totalMs = durations.reduce((sum, duration) => sum + duration, 0);
      const start = performance.now();
      drawScene(ctx, images, currentAssets, 0, 0, title);
      recorder.start(500);
      setStatus("Rendering your multi-scene film cut. Keep BRASSAY open until the download starts.");
      const frame = (now: number) => {
        const elapsed = Math.min(now - start, totalMs);
        let sceneIndex = 0;
        let sceneStart = 0;
        while (sceneIndex < durations.length - 1 && elapsed >= sceneStart + durations[sceneIndex]) {
          sceneStart += durations[sceneIndex];
          sceneIndex++;
        }
        const progress = Math.min(1, Math.max(0, (elapsed - sceneStart) / durations[sceneIndex]));
        drawScene(ctx, images, currentAssets, sceneIndex, progress, title);
        if (elapsed >= totalMs) {
          recorder.stop();
          return;
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Could not render this image sequence.");
    }
  }

  const totalSeconds = assets.reduce((sum, asset) => sum + asset.seconds, 0);

  return (
    <section className="mt-8 rounded-2xl border border-cyan-800 bg-slate-900 p-5 sm:p-7">
      <p className="text-xs font-bold tracking-[0.2em] text-cyan-300">BRASSAY LOCAL MEDIA ENGINE • MULTI-SCENE CUT V2</p>
      <h2 className="mt-2 text-2xl font-black">Build a film from your scenes</h2>
      <p className="mt-2 text-sm leading-6 text-slate-300">Add up to 8 images from your Android phone, edit each scene title and caption, set shot length and arrange the sequence. BRASSAY adds cinematic camera movement and cross-dissolve transitions, then records a WebM locally in your browser. Your images stay on your device.</p>
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={event => addFiles(event.target.files)} />
      <button type="button" onClick={() => inputRef.current?.click()} disabled={busy || assets.length >= 8} className="mt-4 w-full rounded-xl border border-cyan-500 px-4 py-3 font-bold text-cyan-200 disabled:opacity-50">Add images from phone ({assets.length}/8)</button>
      {assets.length > 0 && <ol className="mt-4 space-y-3">
        {assets.map((asset, index) => (
          <li key={asset.id} className="rounded-xl bg-slate-950 p-3">
            <div className="flex items-center gap-3">
              <img src={asset.url} alt="" className="h-14 w-20 rounded object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-slate-400">{index + 1}. {asset.name}</p>
                <p className="text-sm font-semibold text-cyan-100">Scene {index + 1}</p>
              </div>
              <div className="flex gap-1">
                <button type="button" aria-label="Move scene up" onClick={() => moveAsset(index, -1)} disabled={busy || index === 0} className="rounded border border-slate-700 px-3 py-2 text-sm disabled:opacity-30">↑</button>
                <button type="button" aria-label="Move scene down" onClick={() => moveAsset(index, 1)} disabled={busy || index === assets.length - 1} className="rounded border border-slate-700 px-3 py-2 text-sm disabled:opacity-30">↓</button>
                <button type="button" onClick={() => removeAsset(asset.id)} disabled={busy} className="rounded border border-red-900 px-3 py-2 text-xs text-red-300 disabled:opacity-50">×</button>
              </div>
            </div>
            <label className="mt-3 block text-xs font-semibold text-slate-400">Scene title</label>
            <input value={asset.title} onChange={event => updateAsset(asset.id, { title: event.target.value })} disabled={busy} maxLength={56} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-sm text-white" />
            <label className="mt-2 block text-xs font-semibold text-slate-400">Scene caption</label>
            <input value={asset.caption} onChange={event => updateAsset(asset.id, { caption: event.target.value })} disabled={busy} maxLength={110} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-sm text-white" />
            <label className="mt-2 block text-xs font-semibold text-slate-400">Shot duration: {asset.seconds} seconds</label>
            <input type="range" min="2" max="10" step="1" value={asset.seconds} onChange={event => updateAsset(asset.id, { seconds: Number(event.target.value) })} disabled={busy} className="mt-1 w-full accent-cyan-500" />
          </li>
        ))}
      </ol>}
      <div className="mt-3 flex justify-between text-xs text-slate-400">
        <span>{assets.length} scenes</span><span>Estimated runtime: {totalSeconds}s</span>
      </div>
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="mt-5 aspect-video w-full rounded-xl border border-slate-700 bg-slate-950" />
      <button type="button" onClick={renderMovie} disabled={busy || assets.length === 0} className="mt-4 w-full rounded-xl bg-cyan-700 px-5 py-4 font-bold text-white disabled:opacity-50">{busy ? "Rendering locally…" : "CREATE MULTI-SCENE FILM CUT"}</button>
      {status && <p role="status" className="mt-3 rounded-lg bg-cyan-950 p-3 text-sm text-cyan-200">{status}</p>}
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-950 p-3 text-sm text-red-300">{error}</p>}
      <p className="mt-3 text-xs text-slate-500">Output: 960 × 540 WebM • 2–10 seconds per scene • up to 8 scenes • adjustable shot lengths • cross-dissolve transitions. This is an offline editing renderer, not a trained text-to-video model.</p>
    </section>
  );
}
