"use client";

import { useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase-browser";

type Clip = { id: string; name: string; url: string; file: File };

export default function ProductionStudio() {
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
    setBusy(true); setError(""); setStatus("");
    try {
      const response = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: dialogue, voice, delivery })
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Voice generation failed.");
      }
      const blob = await response.blob();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(blob));
      setStatus("Your character voice is ready.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Voice generation failed.");
    } finally { setBusy(false); }
  }

  async function generateVideo() {
    if (!videoPrompt.trim() || videoBusy) return;
    setVideoBusy(true); setError(""); setStatus(""); setGeneratedVideoUrl("");
    try {
      if (!supabase) throw new Error("Supabase is not configured. Please contact the studio owner.");
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in through Studio owner access before generating video.");
      const response = await fetch("/api/video/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ prompt: videoPrompt.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "WAN video generation failed.");
      if (!data.videoUrl) throw new Error("RunPod finished without returning a video URL.");
      setGeneratedVideoUrl(data.videoUrl);
      setStatus("Your WAN 2.6 scene is ready. You can preview it and add it to your movie clips.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "WAN video generation failed.");
    } finally { setVideoBusy(false); }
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
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(t => MediaRecorder.isTypeSupported(t));
    if (!mime) {
      video.remove();
      setError("This browser does not support WebM movie export.");
      return;
    }
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onerror = () => {
      setError("Movie export failed in this browser. Try fewer or shorter clips.");
      setExporting(false);
      video.remove();
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "brassay-studios-movie.webm";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      stream.getTracks().forEach(track => track.stop());
      video.remove();
      setExporting(false);
      setStatus("Movie exported as a WebM video file. You can save it on your Android phone.");
    };
    let index = 0;
    const playNext = async () => {
      if (index >= clips.length) {
        recorder.stop();
        return;
      }
      video.src = clips[index].url;
      video.load();
      try {
        await video.play();
      } catch {
        recorder.stop();
        setError("Playback was blocked. Tap the export button again and allow video playback.");
      }
      index += 1;
    };
    video.onended = () => { void playNext(); };
    video.onerror = () => {
      if (recorder.state === "recording") recorder.stop();
      setError("A clip could not be read. Remove it and try another video file.");
    };
    setExporting(true);
    setError("");
    setStatus("Combining clips in order. Keep this page open until the download starts.");
    recorder.start(1000);
    await playNext();
  }

  function addGeneratedVideo() {
    if (!generatedVideoUrl) return;
    const clip: Clip = {
      id: crypto.randomUUID(),
      name: "WAN 2.6 generated scene",
      url: generatedVideoUrl,
      file: new File([], "wan-2-6-scene.mp4", { type: "video/mp4" })
    };
    setClips(old => [...old, clip]);
    setActive(clip.id);
    setStatus("WAN 2.6 scene added to your editing timeline.");
  }

  return <section className="mt-8 space-y-7">
    <div className="mx-auto max-w-5xl space-y-7">
      <header className="text-center">
        <p className="text-sm font-bold tracking-[0.3em] text-purple-400">BRASSAY STUDIOS</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">MOVIE PRODUCTION STUDIO</h1>
        <p className="mt-2 text-slate-400">Generate silent video scenes, arrange clips and export your movie on Android.</p>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">1. AI character voice and narration</h2>
        <p className="mt-1 text-sm text-slate-400">Optional voice creation. WAN scene generation below does not request character voices.</p>
        <label className="mt-5 block text-sm font-semibold">Dialogue or narration</label>
        <textarea value={dialogue} onChange={e => setDialogue(e.target.value)} maxLength={4000} rows={5} placeholder="Type what your character should say..." className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="grid gap-3 sm:grid-cols-2"><select value={voice} onChange={e => setVoice(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-white">
            {["alloy","ash","ballad","coral","echo","fable","onyx","nova","sage","shimmer"].map(v => <option key={v} value={v}>{v}</option>)}
          </select><select value={delivery} onChange={e => setDelivery(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"><option value="natural">Natural conversation</option><option value="emotional">Emotional</option><option value="excited">Excited</option><option value="sad">Sad</option><option value="angry">Angry</option><option value="whisper">Whisper</option></select></div>
          <button onClick={createVoice} disabled={busy || !dialogue.trim()} className="rounded-xl bg-purple-600 p-3 font-bold disabled:opacity-50">{busy ? "Generating voice..." : "Generate AI voice"}</button>
        </div>
        {audioUrl && <div className="mt-4 rounded-xl bg-slate-950 p-4"><audio controls src={audioUrl} className="w-full" /><a href={audioUrl} download="brassay-character-voice.mp3" className="mt-3 inline-block text-sm font-semibold text-purple-300 underline">Download MP3 voice</a></div>}
      </section>

      <section className="rounded-2xl border border-purple-700 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">2. Generate a movie scene with WAN 2.6</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">Enter one scene prompt from your storyboard. WAN 2.6 creates a video clip from text. It will not generate character dialogue or voice in this app workflow.</p>
        <label className="mt-4 block text-sm font-semibold">Scene prompt</label>
        <textarea value={videoPrompt} onChange={e => setVideoPrompt(e.target.value)} maxLength={5000} rows={5} placeholder="Example: A cinematic wide shot of a masked guardian standing on a rain-soaked rooftop at night..." className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />
        <p className="mt-3 text-xs leading-5 text-amber-200">Paid generation: RunPod currently lists WAN 2.6 T2V at $0.50 for a 5-second 720p clip, $1.00 for 10 seconds and $1.50 for 15 seconds. Confirm your RunPod balance before generating. <a href="https://www.runpod.io/models/alibaba-wan-2-6-t2v" target="_blank" rel="noreferrer" className="underline">View model pricing</a>.</p>
        <button onClick={generateVideo} disabled={videoBusy || !videoPrompt.trim()} className="mt-4 w-full rounded-xl bg-purple-600 p-4 font-bold disabled:opacity-50">{videoBusy ? "Generating WAN 2.6 scene..." : "Generate silent video scene"}</button>
        {generatedVideoUrl && <div className="mt-5 space-y-3"><video src={generatedVideoUrl} controls playsInline className="max-h-[420px] w-full rounded-xl bg-black" /><button onClick={addGeneratedVideo} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold">Add scene to movie clips</button></div>}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">3. Video clip editor and movie export</h2>
        <p className="mt-1 text-sm text-slate-400">Add generated scenes or your own video files, preview them and arrange the order.</p>
        <input ref={inputRef} type="file" accept="video/*" multiple onChange={e => addFiles(e.target.files)} className="hidden" />
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={() => inputRef.current?.click()} className="rounded-xl border border-purple-500 px-5 py-3 font-semibold text-purple-200">＋ Add video clips</button>
          <button onClick={exportMovie} disabled={!clips.length || exporting} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold disabled:opacity-50">{exporting ? "Exporting movie..." : "Export combined movie"}</button>
        </div>
        {activeClip && <div className="mt-5"><video key={activeClip.id} src={activeClip.url} controls playsInline className="max-h-[420px] w-full rounded-xl bg-black" /><p className="mt-2 text-sm text-slate-300">{activeClip.name}</p></div>}
        {clips.length > 0 ? <ol className="mt-5 space-y-2">{clips.map((clip, index) => <li key={clip.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-950 p-3"><button onClick={() => setActive(clip.id)} className="min-w-0 flex-1 truncate text-left text-sm">{index + 1}. {clip.name}</button><button onClick={() => move(index, -1)} aria-label="Move up" className="rounded bg-slate-800 px-3 py-2">↑</button><button onClick={() => move(index, 1)} aria-label="Move down" className="rounded bg-slate-800 px-3 py-2">↓</button><button onClick={() => removeClip(clip.id)} className="rounded bg-red-950 px-3 py-2 text-red-200">Remove</button></li>)}</ol> : <p className="mt-5 rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">Your video clips will appear here.</p>}
        <p className="mt-4 text-xs leading-5 text-amber-200/80">Export currently creates a combined WebM file in your browser, not MP4. Keep this page open during export. Very long movies or large clips may exceed your phone's available memory. Your local clips stay in this browser session.</p>
      </section>
      {status && <p role="status" className="rounded-xl bg-emerald-950 p-4 text-sm text-emerald-200">{status}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-950 p-4 text-sm text-red-200">{error}</p>}
      <footer className="pb-6 text-center text-xs text-slate-500">© 2026 BRASSAY STUDIOS</footer>
    </div>
  </section>;
}
