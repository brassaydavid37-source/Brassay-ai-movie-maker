"use client";

import { useMemo, useRef, useState } from "react";
import { speakWithDeviceVoice } from "../lib/brassay-production-engine";
import { createSupportedMediaRecorder } from "../lib/media-export";
import { recordActivity } from "@/lib/activity";

type Clip = { id: string; name: string; url: string; file: File };
type StoryScene = { title?: string; description?: string; prompt?: string };
type ProductionStudioProps = { movieTitle?: string; scenes?: StoryScene[] };

export default function ProductionStudio({ movieTitle = "BRASSAY STUDIOS Movie", scenes = [] }: ProductionStudioProps) {
  const [clips, setClips] = useState<Clip[]>([]);
  const [active, setActive] = useState("");
  const [dialogue, setDialogue] = useState("");
  const [voice, setVoice] = useState("alloy");
  const [delivery, setDelivery] = useState("natural");
  const [audioUrl, setAudioUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [videoPrompt, setVideoPrompt] = useState("");
  const [videoBusy, setVideoBusy] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const activeClip = useMemo(() => clips.find(c => c.id === active), [clips, active]);

  function addFiles(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files).filter(f => f.type.startsWith("video/"));
    const added = incoming.map(file => ({ id: crypto.randomUUID(), name: file.name, url: URL.createObjectURL(file), file }));
    setClips(old => [...old, ...added]);
    if (!active && added[0]) setActive(added[0].id);
    setError(incoming.length ? "" : "Choose video files such as MP4 or WebM.");
    setStatus(incoming.length ? `${incoming.length} clip(s) added. Arrange them below before exporting.` : "");
    if (incoming.length) void recordActivity({ eventName: "media.uploaded", category: "media", metadata: { mediaType: "video", format: incoming.length + " clip(s)" } });
  }

  function move(index: number, direction: -1 | 1) {
    setClips(old => {
      const next = [...old];
      const target = index + direction;
      if (target < 0 || target >= next.length) return old;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeClip(id: string) {
    setClips(old => {
      const clip = old.find(c => c.id === id);
      if (clip) URL.revokeObjectURL(clip.url);
      const next = old.filter(c => c.id !== id);
      if (active === id) setActive(next[0]?.id || "");
      return next;
    });
  }

  async function createVoice() {
    if (!dialogue.trim()) return;
    setError("");
    const started = speakWithDeviceVoice(dialogue, { lang: "en-US" });
    if (started) setStatus("Playing dialogue with your phone's installed speech voice. This is a device preview, not a BRASSAY neural voice or downloadable MP3.");
    else setError("Speech preview is not supported by this browser. You can import an audio recording from your phone.");
  }

  async function generateVideo() {
    if (!videoPrompt.trim() || videoBusy) return;
    setVideoBusy(true); setError("");
    setStatus("Rendering a short BRASSAY local animated storyboard scene...");
    try {
      if (typeof MediaRecorder === "undefined") throw new Error("This browser does not support local video recording. Try Chrome on Android.");
      const canvas = document.createElement("canvas"); canvas.width = 1280; canvas.height = 720;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Could not start the browser graphics renderer.");
      const stream = canvas.captureStream(24);
      const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
      if (!mime) throw new Error("This browser cannot record WebM video.");
      const recorder = new MediaRecorder(stream, { mimeType: mime }); const chunks: BlobPart[] = [];
      const finished = new Promise<Blob>((resolve, reject) => {
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = () => reject(new Error("The browser could not finish recording this scene."));
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
      });
      const title = videoPrompt.trim().slice(0, 110); const startedAt = performance.now(); const duration = 6000;
      const draw = (now: number) => {
        const p = Math.min(1, (now - startedAt) / duration); const w = canvas.width; const h = canvas.height;
        const bg = ctx.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#071426"); bg.addColorStop(.55, "#31204d"); bg.addColorStop(1, "#080b18");
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        const glow = ctx.createRadialGradient(w * (.25 + p * .5), h * .43, 10, w * (.25 + p * .5), h * .43, 300);
        glow.addColorStop(0, "rgba(139,92,246,.42)"); glow.addColorStop(1, "rgba(139,92,246,0)"); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(255,255,255,.12)"; for (let i=0;i<70;i++) { ctx.beginPath(); ctx.arc((i*173+p*90)%w,(i*97)%h,(i%3)+1,0,Math.PI*2); ctx.fill(); }
        ctx.textAlign = "center"; ctx.fillStyle = "#c4b5fd"; ctx.font = "700 22px Arial"; ctx.fillText("BRASSAY STUDIOS  •  LOCAL STORYBOARD ANIMATIC",w/2,115);
        ctx.fillStyle = "#fff"; ctx.font = "800 42px Arial"; let line = ""; const lines: string[] = [];
        for (const word of title.split(/\\s+/)) { const test = line ? line + " " + word : word; if (ctx.measureText(test).width > 980 && line) { lines.push(line); line = word; } else line = test; }
        if (line) lines.push(line); lines.slice(0,3).forEach((value,index) => ctx.fillText(value,w/2,315+index*58));
        ctx.fillStyle = "rgba(255,255,255,.72)"; ctx.font = "24px Arial"; ctx.fillText("Scene preview — locally rendered from your prompt",w/2,535);
        ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(180,610,920,6); ctx.fillStyle = "#a78bfa"; ctx.fillRect(180,610,920*p,6);
        if (p < 1) requestAnimationFrame(draw); else recorder.stop();
      };
      recorder.start(); requestAnimationFrame(draw); const blob = await finished;
      if (!blob.size) throw new Error("The browser produced an empty video file.");
      const url = URL.createObjectURL(blob); setGeneratedVideoUrl(url);
      setStatus("Your 6-second local storyboard animatic is ready. Add it to the timeline. This is graphic animation, not neural AI footage.");
      void recordActivity({ eventName: "production.job_completed", category: "production", metadata: { jobType: "local-storyboard-render" } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Local scene rendering failed."); }
    finally { setVideoBusy(false); }
  }
  async function exportMovie() {
    if (!clips.length || exporting) return;

    const video = document.createElement("video");
    video.muted = false;
    video.playsInline = true;
    video.preload = "auto";
    video.style.position = "fixed";
    video.style.left = "-10000px";
    document.body.appendChild(video);

    const capture = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
    if (!capture || typeof MediaRecorder === "undefined") {
      video.remove();
      setError("This browser cannot combine clips. Try the latest Chrome browser on Android.");
      return;
    }

    const stream = capture.call(video);
    const recording = createSupportedMediaRecorder(stream);
    if (!recording) {
      stream.getTracks().forEach(track => track.stop());
      video.remove();
      setError("This browser cannot create an MP4 or WebM recording. Update Chrome and try again.");
      return;
    }

    const { recorder, format } = recording;
    const chunks: BlobPart[] = [];
    let index = 0;
    let failed = false;
    let cleanedUp = false;

    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      stream.getTracks().forEach(track => track.stop());
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.remove();
      setExporting(false);
    };

    const fail = (message: string) => {
      failed = true;
      setError(message);
      if (recorder.state !== "inactive") recorder.stop();
      else cleanup();
    };

    recorder.ondataavailable = event => {
      if (event.data.size) chunks.push(event.data);
    };
    recorder.onerror = () => {
      failed = true;
      setError("Movie export failed in this browser. Try fewer or shorter clips.");
      if (recorder.state === "inactive") cleanup();
    };
    recorder.onstop = () => {
      if (failed || chunks.length === 0) {
        cleanup();
        return;
      }

      const blob = new Blob(chunks, { type: format.mimeType });
      if (!blob.size) {
        setError("The browser produced an empty movie file. Please try exporting again.");
        cleanup();
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const safeTitle = movieTitle.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "brassay-movie";
      link.download = `${safeTitle}-movie.${format.extension}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      cleanup();
      setStatus(`Movie exported as ${format.extension.toUpperCase()}. You can save it on your Android phone.`);
      void recordActivity({ eventName: "media.exported", category: "media", metadata: { mediaType: "movie", format: format.extension, projectTitle: movieTitle } });
    };

    const playNext = async () => {
      if (failed || recorder.state !== "recording") return;
      if (index >= clips.length) {
        recorder.stop();
        return;
      }

      const clip = clips[index++];
      video.pause();
      video.src = clip.url;
      video.load();

      try {
        await new Promise<void>((resolve, reject) => {
          const onReady = () => {
            video.removeEventListener("loadeddata", onReady);
            video.removeEventListener("error", onError);
            resolve();
          };
          const onError = () => {
            video.removeEventListener("loadeddata", onReady);
            video.removeEventListener("error", onError);
            reject(new Error(`Could not read ${clip.name}.`));
          };
          video.addEventListener("loadeddata", onReady, { once: true });
          video.addEventListener("error", onError, { once: true });
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) onReady();
        });

        await video.play();
      } catch {
        fail("A clip could not be loaded or played. Remove that clip and try exporting again.");
      }
    };

    video.onended = () => { void playNext(); };
    video.onerror = () => {
      if (!failed) fail("A clip could not be read. Remove it and try another video file.");
    };

    setExporting(true);
    setError("");
    setStatus("Preparing clips and combining them in order. Keep this page open until the download starts.");
    recorder.start(1000);
    await playNext();
  }

  function addGeneratedVideo() {
    if (!generatedVideoUrl) return;
    const clip: Clip = {
      id: crypto.randomUUID(),
      name: `Scene ${clips.length + 1} · BRASSAY storyboard`,
      url: generatedVideoUrl,
      file: new File([], "brassay-local-animatic.webm", { type: "video/webm" })
    };
    setClips(old => [...old, clip]);
    setActive(clip.id);
    setStatus("Imported scene added to your editing timeline.");
    void recordActivity({ eventName: "media.uploaded", category: "media", metadata: { mediaType: "generated-storyboard" } });
  }

  return <section className="mt-8 space-y-7">
    <div className="mx-auto max-w-5xl space-y-7">
      <header className="text-center">
        <p className="text-sm font-bold tracking-[0.3em] text-purple-400">BRASSAY STUDIOS</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">BRASSAY MOVIE EDITOR</h1>
        <p className="mt-2 text-sm text-purple-200">{movieTitle}</p>
        <p className="mt-2 text-slate-400">Prepare prompts, import media, arrange clips and export your movie on Android.</p>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">1. Character dialogue and audio</h2>
        <p className="mt-1 text-sm text-slate-400">No paid voice API is connected. Built-in BRASSAY speech synthesis is not ready; use audio files from your phone.</p>
        <label className="mt-5 block text-sm font-semibold">Dialogue or narration</label>
        <textarea value={dialogue} onChange={e => setDialogue(e.target.value)} maxLength={4000} rows={5} placeholder="Type what your character should say..." className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="grid gap-3 sm:grid-cols-2"><select value={voice} onChange={e => setVoice(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-white">
            {["alloy","ash","ballad","coral","echo","fable","onyx","nova","sage","shimmer"].map(v => <option key={v} value={v}>{v}</option>)}
          </select><select value={delivery} onChange={e => setDelivery(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"><option value="natural">Natural conversation</option><option value="emotional">Emotional</option><option value="excited">Excited</option><option value="sad">Sad</option><option value="angry">Angry</option><option value="whisper">Whisper</option></select></div>
          <button onClick={createVoice} disabled={busy || !dialogue.trim()} className="rounded-xl bg-purple-600 p-3 font-bold disabled:opacity-50">{busy ? "Generating voice..." : "Preview dialogue on this device"}</button>
        </div>
        {audioUrl && <div className="mt-4 rounded-xl bg-slate-950 p-4"><audio controls src={audioUrl} className="w-full" /><a href={audioUrl} download="brassay-character-voice.mp3" className="mt-3 inline-block text-sm font-semibold text-purple-300 underline">Download MP3 voice</a></div>}
      </section>

      <section className="rounded-2xl border border-purple-700 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">2. Prepare your video scene</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">Write a scene prompt and render a short local storyboard animatic. This creates graphic motion, not photorealistic AI footage.</p>
        {scenes.length > 0 && <div className="mt-4 rounded-xl border border-purple-900 bg-slate-950 p-4">
          <h3 className="font-semibold text-purple-200">Story pipeline · {scenes.length} planned scene(s)</h3>
          <p className="mt-1 text-xs text-slate-400">Choose a scene to send its story description into the local storyboard renderer.</p>
          <div className="mt-3 grid gap-2">
            {scenes.map((scene, index) => <button key={index} type="button" onClick={() => { setVideoPrompt([scene.title, scene.description, scene.prompt].filter(Boolean).join("\n\n")); setStatus(`Scene ${index + 1} loaded into the storyboard prompt. Render it, then add it to the timeline.`); }} className="rounded-lg border border-slate-700 p-3 text-left text-sm hover:border-purple-500">
              <span className="font-semibold text-white">{index + 1}. {scene.title || `Scene ${index + 1}`}</span>
              <span className="mt-1 block text-slate-400">{(scene.description || scene.prompt || "No scene description").slice(0, 180)}</span>
            </button>)}
          </div>
        </div>}
        <label className="mt-4 block text-sm font-semibold">Scene prompt</label>
        <textarea value={videoPrompt} onChange={e => setVideoPrompt(e.target.value)} maxLength={5000} rows={5} placeholder="Example: A cinematic wide shot of a masked guardian standing on a rain-soaked rooftop at night..." className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
        <p className="mt-3 text-xs leading-5 text-amber-200">No paid API is called. This creates a short graphic storyboard animation in your browser; independent neural video synthesis is still future development.</p>
        <button onClick={generateVideo} disabled={videoBusy || !videoPrompt.trim()} className="mt-4 w-full rounded-xl bg-purple-600 p-4 font-bold disabled:opacity-50">{videoBusy ? "Rendering local animatic..." : "Render 6-second local animatic"}</button>
        {generatedVideoUrl && <div className="mt-5 space-y-3"><video src={generatedVideoUrl} controls playsInline className="max-h-[420px] w-full rounded-xl bg-black" /><button onClick={addGeneratedVideo} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold">Add scene to movie clips</button></div>}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">3. Video clip editor and movie export</h2>
        <p className="mt-1 text-sm text-slate-400">Add generated scenes or your own video files, preview them and arrange the order. Export as MP4 when supported, otherwise WebM.</p>
        <input ref={inputRef} type="file" accept="video/*" multiple onChange={e => addFiles(e.target.files)} className="hidden" />
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={() => inputRef.current?.click()} className="rounded-xl border border-purple-500 px-5 py-3 font-semibold text-purple-200">＋ Add video clips</button>
          <button onClick={exportMovie} disabled={!clips.length || exporting} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold disabled:opacity-50">{exporting ? "Exporting movie..." : "Export combined movie"}</button>
        </div>
        {activeClip && <div className="mt-5"><video key={activeClip.id} src={activeClip.url} controls playsInline className="max-h-[420px] w-full rounded-xl bg-black" /><p className="mt-2 text-sm text-slate-300">{activeClip.name}</p></div>}
        {clips.length > 0 ? <ol className="mt-5 space-y-2">{clips.map((clip, index) => <li key={clip.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-950 p-3"><button onClick={() => setActive(clip.id)} className="min-w-0 flex-1 truncate text-left text-sm">{index + 1}. {clip.name}</button><button onClick={() => move(index, -1)} aria-label="Move up" className="rounded bg-slate-800 px-3 py-2">↑</button><button onClick={() => move(index, 1)} aria-label="Move down" className="rounded bg-slate-800 px-3 py-2">↓</button><button onClick={() => removeClip(clip.id)} className="rounded bg-red-950 px-3 py-2 text-red-200">Remove</button></li>)}</ol> : <p className="mt-5 rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">Your video clips will appear here.</p>}
        <p className="mt-4 text-xs leading-5 text-amber-200/80">BRASSAY exports MP4 when your browser supports MP4 recording; otherwise it uses WebM. This is local browser encoding, not neural video generation. Neural image, video and voice models are not included yet. Keep this page open during export. Very long movies or large clips may exceed your phone's available memory. Your local clips stay in this browser session.</p>
      </section>
      {status && <p role="status" className="rounded-xl bg-emerald-950 p-4 text-sm text-emerald-200">{status}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-950 p-4 text-sm text-red-200">{error}</p>}
      <footer className="pb-6 text-center text-xs text-slate-500">© 2026 BRASSAY STUDIOS</footer>
    </div>
  </section>;
}
