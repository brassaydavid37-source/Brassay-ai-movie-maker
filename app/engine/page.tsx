"use client";

import { useState } from "react";

type VideoFile = { filename: string; url: string };

export default function BrassayEnginePage() {
  const [style, setStyle] = useState("anime");
  const [prompt, setPrompt] = useState("");
  const [jobId, setJobId] = useState("");
  const [status, setStatus] = useState("");
  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    if (!prompt.trim()) return;
    setBusy(true); setError(""); setVideos([]); setStatus("Sending your scene to BRASSAY...");
    try {
      const stylePrompt = style === "anime"
        ? "Japanese 2D anime film, consistent character design, expressive animation, cinematic lighting. "
        : "Photorealistic live-action cinema, realistic human anatomy, natural facial expressions and body movement, cinematic lighting. ";
      const response = await fetch("/api/video/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: stylePrompt + prompt.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "BRASSAY could not start the render.");
      setJobId(data.jobId);
      setStatus("Your scene is queued on BRASSAY's private GPU engine.");
    } catch (e) {
      setStatus("");
      setError(e instanceof Error ? e.message : "Could not start video generation.");
    } finally { setBusy(false); }
  }

  async function checkStatus() {
    if (!jobId) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/video/generate?jobId=" + encodeURIComponent(jobId));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not check render.");
      setVideos(Array.isArray(data.videos) ? data.videos : []);
      setStatus(data.status === "completed" ? "Your scene is ready." : data.status === "completed_without_video" ? "The workflow finished but did not return a video. Check its video output node." : "Still rendering. Check again shortly.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check render status.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="text-center">
        <p className="text-sm font-bold tracking-[0.3em] text-purple-400">BRASSAY STUDIOS</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">BRASSAY AI VIDEO ENGINE</h1>
        <p className="mt-2 text-slate-400">Create anime and realistic movie scenes inside BRASSAY.</p>
        <a href="/" className="mt-4 inline-block text-sm text-purple-300 underline">← Back to Movie Maker</a>
      </header>
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">Create a scene</h2>
        <label className="mt-5 block text-sm font-semibold">Visual style</label>
        <select value={style} onChange={e => setStyle(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white">
          <option value="anime">Japanese 2D anime</option>
          <option value="realistic">Realistic human-like movie</option>
        </select>
        <label className="mt-4 block text-sm font-semibold">Describe your scene</label>
        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={6} maxLength={4500} placeholder="Describe the characters, action, location, camera movement and emotion..." className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
        <button onClick={generate} disabled={busy || !prompt.trim()} className="mt-4 w-full rounded-xl bg-purple-600 p-4 font-bold disabled:opacity-50">{busy ? "Working..." : "Generate with BRASSAY"}</button>
        {jobId && <div className="mt-4 rounded-xl bg-slate-950 p-4"><p className="break-all text-xs text-slate-400">Render ID: {jobId}</p><p className="mt-2 text-sm text-purple-200">{status}</p><button onClick={checkStatus} disabled={busy} className="mt-3 rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold disabled:opacity-50">Check render status</button></div>}
        {videos.map(video => <div key={video.filename} className="mt-4 rounded-xl bg-slate-950 p-3"><video controls playsInline src={video.url} className="w-full rounded-lg" /><a href={video.url} download={video.filename} className="mt-3 inline-block text-sm font-semibold text-purple-300 underline">Download scene video</a></div>)}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</p>}
      </section>
      <p className="text-xs leading-5 text-slate-500">The GPU worker and its ComfyUI workflow must be configured by the project owner before rendering can run. GPU compute has a usage cost; this page itself does not start a paid server.</p>
      <footer className="text-center text-xs text-slate-500">© 2026 BRASSAY STUDIOS</footer>
    </div>
  </main>;
}
