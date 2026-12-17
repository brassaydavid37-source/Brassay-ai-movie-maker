"use client";

import { useEffect, useRef, useState } from "react";
import { createSupportedMediaRecorder } from "@/app/lib/media-export";

type Scene = { title?: string; description?: string };
type Asset = { id: string; name: string; url: string };
type Props = { title: string; scenes: Scene[] };

const WIDTH = 960;
const HEIGHT = 540;
const CLIP_SECONDS = 4;

function drawStill(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  index: number,
  progress: number,
  title: string,
  scene: Scene | undefined
) {
  const scale = 1.04 + progress * 0.10;
  const imageRatio = image.width / image.height;
  const canvasRatio = WIDTH / HEIGHT;
  let baseWidth = WIDTH;
  let baseHeight = HEIGHT;
  if (imageRatio > canvasRatio) baseWidth = HEIGHT * imageRatio;
  else baseHeight = WIDTH / imageRatio;
  const drawWidth = baseWidth * scale;
  const drawHeight = baseHeight * scale;
  const drift = (progress - 0.5) * 34;
  const x = (WIDTH - drawWidth) / 2 + (index % 2 ? drift : -drift);
  const y = (HEIGHT - drawHeight) / 2 + (index % 2 ? -drift * 0.35 : drift * 0.35);

  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(image, x, y, drawWidth, drawHeight);

  const shade = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  shade.addColorStop(0, "rgba(0,0,0,0.10)");
  shade.addColorStop(0.52, "rgba(0,0,0,0.02)");
  shade.addColorStop(1, "rgba(0,0,0,0.76)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const heading = (scene?.title || `Shot ${index + 1}`).slice(0, 56);
  const caption = (scene?.description || title).replace(/\\s+/g, " ").slice(0, 105);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px Arial";
  ctx.fillText(heading, 48, HEIGHT - 104);
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "20px Arial";
  ctx.fillText(caption, 50, HEIGHT - 62);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = "14px Arial";
  ctx.fillText(`BRASSAY STUDIOS  •  SHOT ${String(index + 1).padStart(2, "0")}`, 50, 42);

  const fade = Math.min(1, progress * 8, (1 - progress) * 8);
  if (fade < 1) {
    ctx.fillStyle = `rgba(0,0,0,${1 - fade})`;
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
    const next = chosen.map(file => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
      name: file.name,
      url: URL.createObjectURL(file)
    }));
    setAssets(current => [...current, ...next]);
    setError("");
    setStatus(`${next.length} image(s) added. Arrange them in the order you want in your movie.`);
    if (inputRef.current) inputRef.current.value = "";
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
    setStatus("Loading your images into the local BRASSAY renderer…");

    try {
      const images = await Promise.all(currentAssets.map(asset => new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Could not load ${asset.name}`));
        image.src = asset.url;
      })));

      const stream = canvas.captureStream(20);
      const recording = createSupportedMediaRecorder(stream, { videoBitsPerSecond: 2_000_000 });
      if (!recording) {
        stream.getTracks().forEach(track => track.stop());
        throw new Error("This browser cannot create an MP4 or WebM recording. Update Chrome and try again.");
      }
      const { recorder, format } = recording;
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
        const blob = new Blob(chunks, { type: format.mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `brassay-image-motion-cut.${format.extension}`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        stream.getTracks().forEach(track => track.stop());
        setBusy(false);
        setStatus(`Your image-based motion cut has been exported as ${format.extension.toUpperCase()}. It uses your images with camera movement and titles; it is not AI-generated footage.`);
      };

      const totalMs = images.length * CLIP_SECONDS * 1000;
      const start = performance.now();
      recorder.start(500);
      setStatus("Rendering your local image-motion cut. Keep BRASSAY open until the download starts.");
      const frame = (now: number) => {
        const elapsed = now - start;
        const index = Math.min(Math.floor(elapsed / (CLIP_SECONDS * 1000)), images.length - 1);
        const progress = Math.min(1, (elapsed - index * CLIP_SECONDS * 1000) / (CLIP_SECONDS * 1000));
        drawStill(ctx, images[index], index, progress, title, scenes[index]);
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

  return (
    <section className="mt-8 rounded-2xl border border-cyan-800 bg-slate-900 p-5 sm:p-7">
      <p className="text-xs font-bold tracking-[0.2em] text-cyan-300">BRASSAY LOCAL MEDIA ENGINE • NO AI API</p>
      <h2 className="mt-2 text-2xl font-black">Turn your images into a moving film cut</h2>
      <p className="mt-2 text-sm leading-6 text-slate-300">Choose up to 8 images from your Android phone. BRASSAY adds slow cinematic camera movement, scene captions and fades, then records MP4 when your browser supports it, otherwise WebM. Your images stay on your device during rendering.</p>
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={event => addFiles(event.target.files)} />
      <button type="button" onClick={() => inputRef.current?.click()} disabled={busy || assets.length >= 8} className="mt-4 w-full rounded-xl border border-cyan-500 px-4 py-3 font-bold text-cyan-200 disabled:opacity-50">Add images from phone ({assets.length}/8)</button>
      {assets.length > 0 && <ol className="mt-4 space-y-2">
        {assets.map((asset, index) => (
          <li key={asset.id} className="flex items-center gap-3 rounded-lg bg-slate-950 p-2">
            <img src={asset.url} alt="" className="h-12 w-16 rounded object-cover" />
            <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{index + 1}. {asset.name}</span>
            <button type="button" onClick={() => removeAsset(asset.id)} disabled={busy} className="rounded border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-50">Remove</button>
          </li>
        ))}
      </ol>}
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="mt-5 aspect-video w-full rounded-xl border border-slate-700 bg-slate-950" />
      <button type="button" onClick={renderMovie} disabled={busy || assets.length === 0} className="mt-4 w-full rounded-xl bg-cyan-700 px-5 py-4 font-bold text-white disabled:opacity-50">{busy ? "Rendering locally…" : "CREATE IMAGE-MOTION VIDEO"}</button>
      {status && <p role="status" className="mt-3 rounded-lg bg-cyan-950 p-3 text-sm text-cyan-200">{status}</p>}
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-950 p-3 text-sm text-red-300">{error}</p>}
      <p className="mt-3 text-xs text-slate-500">Output: 960 × 540 MP4 when supported, otherwise WebM; 4 seconds per image, up to 32 seconds. This is an editing and motion-rendering step, not a trained text-to-video model.</p>
    </section>
  );
}
