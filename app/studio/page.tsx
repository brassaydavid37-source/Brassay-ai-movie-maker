"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Clip = { id: string; name: string; url: string; file: File };
type Readiness = { configured?: Record<string, boolean>; capabilities?: Record<string, boolean>; note?: string };

export default function StudioPage() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [active, setActive] = useState<string>("");
  const [dialogue, setDialogue] = useState("");
  const [voice, setVoice] = useState("alloy");
  const [delivery, setDelivery] = useState("natural");
  const [audioUrl, setAudioUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [statusError, setStatusError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const activeClip = useMemo(() => clips.find(c => c.id === active), [clips, active]);

  useEffect(() => {
    fetch("/api/status", { cache: "no-store" })
      .then(async response => { if (!response.ok) throw new Error("Could not load provider status."); return response.json(); })
      .then(setReadiness)
      .catch(() => setStatusError("Provider readiness could not be checked."));
  }, []);

  function addFiles(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files).filter(f => f.type.startsWith("video/"));
    const added = incoming.map(file => ({ id: crypto.randomUUID(), name: file.name, url: URL.createObjectURL(file), file }));
    setClips(old => [...old, ...added]);
    if (!active && added[0]) setActive(added[0].id);
    setError(incoming.length ? "" : "Choose video files such as MP4 or WebM.");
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
    setBusy(true); setError("");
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
    } catch (e) {
      setError(e instanceof Error ? e.message : "Voice generation failed.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
    <div className="mx-auto max-w-5xl space-y-7">
      <header className="text-center">
        <p className="text-sm font-bold tracking-[0.3em] text-purple-400">BRASSAY STUDIOS</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">MOVIE PRODUCTION STUDIO</h1>
        <p className="mt-2 text-slate-400">Create character voices and organize your generated video clips.</p>
        <a className="mt-4 inline-block text-sm text-purple-300 underline" href="/">← Back to Movie Maker</a>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">Provider readiness</h2>
        <p className="mt-2 text-sm text-slate-400">This checks whether server-side API settings are present. It does not reveal secret keys or confirm available balance.</p>
        {statusError && <p role="status" className="mt-3 text-sm text-amber-300">{statusError}</p>}
        {!readiness && !statusError && <p className="mt-3 text-sm text-slate-400">Checking configuration…</p>}
        {readiness?.capabilities && <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {Object.entries({ "Story and prompt generation": readiness.capabilities.storyAndPromptGeneration, "Character voice API": readiness.capabilities.characterVoiceGeneration, "Owner verification": readiness.capabilities.ownerVerification, "Direct WAN video API": readiness.capabilities.directVideoGeneration, "Customer checkout": readiness.capabilities.customerCheckout }).map(([label, ready]) => <li key={label} className="flex items-center justify-between rounded-lg bg-slate-950 p-3"><span>{label}</span><span className={ready ? "text-emerald-300" : "text-amber-300"}>{ready ? "Configured" : "Needs setup"}</span></li>)}
        </ul>}
        {readiness?.note && <p className="mt-3 text-xs text-slate-500">{readiness.note}</p>}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">1. AI character voice and narration</h2>
        <p className="mt-1 text-sm text-slate-400">Choose a voice and acting style for more natural, expressive dialogue and narration.</p>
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

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">2. Video clip organizer</h2>
        <p className="mt-1 text-sm text-slate-400">Upload video clips made with your video generator, preview them and arrange their order.</p>
        <input ref={inputRef} type="file" accept="video/*" multiple onChange={e => addFiles(e.target.files)} className="hidden" />
        <button onClick={() => inputRef.current?.click()} className="mt-5 rounded-xl border border-purple-500 px-5 py-3 font-semibold text-purple-200">＋ Add video clips</button>
        {activeClip && <div className="mt-5"><video key={activeClip.id} src={activeClip.url} controls playsInline className="max-h-[420px] w-full rounded-xl bg-black" /><p className="mt-2 text-sm text-slate-300">{activeClip.name}</p></div>}
        {clips.length > 0 ? <ol className="mt-5 space-y-2">{clips.map((clip, index) => <li key={clip.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-950 p-3"><button onClick={() => setActive(clip.id)} className="min-w-0 flex-1 truncate text-left text-sm">{index + 1}. {clip.name}</button><button onClick={() => move(index, -1)} aria-label="Move up" className="rounded bg-slate-800 px-3 py-2">↑</button><button onClick={() => move(index, 1)} aria-label="Move down" className="rounded bg-slate-800 px-3 py-2">↓</button><button onClick={() => removeClip(clip.id)} className="rounded bg-red-950 px-3 py-2 text-red-200">Remove</button></li>)}</ol> : <p className="mt-5 rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">Your video clips will appear here.</p>}
        <p className="mt-4 text-xs leading-5 text-amber-200/80">This first editor version previews and orders clips in this browser session. It does not yet merge them into one exported movie file. Uploaded clips are not saved to an account or cloud storage.</p>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-bold">3. AI video generation</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">Use the scene prompts from Movie Maker with a video-generation service such as Kling. Direct video generation inside BRASSAY requires a supported video-provider API account and its API key; it is not connected yet.</p>
        <a href="https://klingai.com/" target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-semibold text-purple-300 underline">Open Kling AI</a>
      </section>
      {error && <p role="alert" className="rounded-xl bg-red-950 p-4 text-sm text-red-200">{error}</p>}
      <footer className="pb-6 text-center text-xs text-slate-500">© 2026 BRASSAY STUDIOS</footer>
    </div>
  </main>;
}
