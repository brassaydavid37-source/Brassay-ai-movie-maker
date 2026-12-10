"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase-browser";
import ProductionStudio from "@/app/components/production-studio";
import InstantMovieMaker from "@/app/components/instant-movie-maker";

type Character = { name?: string; description?: string; prompt?: string };
type MovieResult = {
  title?: string; logline?: string; synopsis?: string; characters?: Character[];
  scenes?: Array<{ title?: string; description?: string; prompt?: string }>;
  notice?: string;
  [key: string]: unknown;
};

export default function Home() {
  const [idea, setIdea] = useState("");
  const [style, setStyle] = useState("hollywood");
  const [genre, setGenre] = useState("Action");
  const [duration, setDuration] = useState("30 minutes");
  const [mode, setMode] = useState("movie");
  const [result, setResult] = useState<MovieResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const projectInputRef = useRef<HTMLInputElement>(null);
  const [projectMessage, setProjectMessage] = useState("");
  const [engineStatus, setEngineStatus] = useState("Sign in to check the private BRASSAY engine.");
  const [engineOnline, setEngineOnline] = useState(false);
  const [engineChecking, setEngineChecking] = useState(false);

  const refreshEngineStatus = useCallback(async () => {
    if (!supabase) { setEngineStatus("Supabase sign-in is not configured."); return; }
    setEngineChecking(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setEngineOnline(false);
        setEngineStatus("Sign in through Studio owner access to check the engine.");
        return;
      }
      const response = await fetch("/api/engine/status", {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: "no-store"
      });
      const data = await response.json();
      setEngineOnline(Boolean(response.ok && data.online));
      setEngineStatus(data.message || "Could not check the BRASSAY engine.");
      if (data.online && data.model) setEngineStatus(`Online — ${data.model}${data.version ? ` (${data.version})` : ""}`);
    } catch {
      setEngineOnline(false);
      setEngineStatus("Could not check the BRASSAY engine.");
    } finally {
      setEngineChecking(false);
    }
  }, []);

  useEffect(() => { void refreshEngineStatus(); }, [refreshEngineStatus]);

  async function generate() {
    if (!idea.trim()) { setError("Please enter your movie idea first."); return; }
    if (!supabase) { setError("Studio sign-in is not configured. Please contact the studio owner."); return; }
    setLoading(true); setError(""); setResult(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in through Studio owner access before generating.");
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ idea, genre, style, duration, mode })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Generation failed.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  }

  async function buyCredits() {
    setPaymentLoading(true); setPaymentError("");
    try {
      const response = await fetch("/api/nardopay", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Could not create checkout link.");
      window.location.href = data.url;
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "Payment setup failed.");
    } finally { setPaymentLoading(false); }
  }

  function exportProject() {
    const project = {
      format: "brassay-movie-project",
      formatVersion: 1,
      studio: "BRASSAY STUDIOS",
      savedAt: new Date().toISOString(),
      movie: { idea, title: result?.title || "Untitled BRASSAY Movie", genre, style, duration, mode, result }
    };
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (project.movie.title || "brassay-project").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() + ".brassay.json";
    link.click();
    URL.revokeObjectURL(url);
    setProjectMessage("Project file saved. Keep it safe: you can import this same file on another phone or computer running BRASSAY.");
  }

  async function importProject(file?: File) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed?.format !== "brassay-movie-project" || parsed?.formatVersion !== 1 || !parsed?.movie) {
        throw new Error("This is not a supported BRASSAY project file.");
      }
      const movie = parsed.movie;
      setIdea(typeof movie.idea === "string" ? movie.idea : "");
      setGenre(typeof movie.genre === "string" ? movie.genre : "Action");
      setStyle(typeof movie.style === "string" ? movie.style : "hollywood");
      setDuration(typeof movie.duration === "string" ? movie.duration : "30 minutes");
      setMode(typeof movie.mode === "string" ? movie.mode : "movie");
      setResult(movie.result && typeof movie.result === "object" ? movie.result as MovieResult : null);
      setError("");
      setProjectMessage("BRASSAY project loaded. You can continue editing and export it again on this device.");
    } catch (err) {
      setProjectMessage(err instanceof Error ? err.message : "Could not open this project file.");
    } finally {
      if (projectInputRef.current) projectInputRef.current.value = "";
    }
  }

  async function copyText(value: string) {
    try { await navigator.clipboard.writeText(value); alert("Copied!"); }
    catch { alert("Copy failed. Please select and copy the text."); }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 text-center">
          <p className="mb-2 text-sm font-bold tracking-[0.3em] text-purple-400">BRASSAY STUDIOS</p>
          <h1 className="text-3xl font-black sm:text-5xl">BRASSAY AI MOVIE MAKER</h1>
          <p className="mt-3 text-slate-400">BRASSAY-built planning and a no-paid-third-party-API production workspace.</p>
          <a href="/owner" className="mt-3 inline-block text-sm font-semibold text-purple-300 underline">Studio owner sign-in</a>
          <div className="mx-auto mt-5 max-w-xl rounded-xl border border-slate-700 bg-slate-900 p-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-bold">BRASSAY private AI engine</p>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${engineOnline ? "bg-emerald-950 text-emerald-300" : "bg-amber-950 text-amber-200"}`}>{engineOnline ? "ONLINE" : "NOT CONNECTED"}</span>
            </div>
            <p className="mt-2 text-sm text-slate-400">{engineStatus}</p>
            <button onClick={refreshEngineStatus} disabled={engineChecking} className="mt-3 rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200 disabled:opacity-50">{engineChecking ? "Checking..." : "Check engine connection"}</button>
          </div>
        </header>
        <section className="mb-6 rounded-2xl border border-cyan-800 bg-slate-900 p-5">
          <h2 className="text-xl font-bold text-cyan-300">Portable BRASSAY Projects</h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">Save your movie plan as a BRASSAY project file and move it between Android phones and computers. Import the file later to continue working. Your project file contains the story and settings, not generated video footage or large media files.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button onClick={exportProject} className="rounded-xl bg-cyan-700 px-4 py-3 font-bold text-white">Save / Export Project</button>
            <button onClick={() => projectInputRef.current?.click()} className="rounded-xl border border-cyan-600 px-4 py-3 font-bold text-cyan-200">Open / Import Project</button>
          </div>
          <input ref={projectInputRef} type="file" accept=".json,.brassay.json,application/json" className="hidden" onChange={e => importProject(e.target.files?.[0])} />
          {projectMessage && <p role="status" className="mt-3 rounded-lg bg-cyan-950 p-3 text-sm text-cyan-200">{projectMessage}</p>}
        </section>
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl sm:p-7">
          <h2 className="mb-2 text-xl font-bold">BRASSAY Story Planner</h2>
          <p className="mb-5 rounded-lg border border-emerald-800 bg-emerald-950/50 p-3 text-sm text-emerald-200">NO-PAID-API MODE: Story planning runs inside BRASSAY without a paid AI API. Video and voice API calls are switched off to prevent unexpected charges. You can prepare prompts, import media from your phone, edit clips and export WebM. BRASSAY's own AI video and voice engines are not built yet.</p>
          <label className="mb-2 block text-sm font-semibold">Movie idea</label>
          <textarea value={idea} onChange={e => setIdea(e.target.value)} placeholder="Describe the movie you want to create..." rows={5} className="mb-5 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-white outline-none focus:border-purple-500" />
          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold">Movie visual style</label>
            <select value={style} onChange={e => setStyle(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3">
              <option value="hollywood">Hollywood realistic human film</option><option value="anime">Professional Japanese anime film</option>
            </select>
          </div>
          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <div><label className="mb-2 block text-sm font-semibold">Genre</label>
              <select value={genre} onChange={e => setGenre(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3">
                {["Anime","Action","Adventure","Fantasy","Horror","Science Fiction","Romance","Comedy"].map(v => <option key={v}>{v}</option>)}
              </select>
            </div>
            <div><label className="mb-2 block text-sm font-semibold">Movie length</label>
              <select value={duration} onChange={e => setDuration(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3">
                {["1 minute","5 minutes","10 minutes","15 minutes","30 minutes","60 minutes"].map(v => <option key={v}>{v}</option>)}
              </select>
            </div>
          </div>
          <label className="mb-2 block text-sm font-semibold">What do you want to generate?</label>
          <select value={mode} onChange={e => setMode(e.target.value)} className="mb-6 w-full rounded-xl border border-slate-700 bg-slate-950 p-3">
            <option value="movie">Movie story and scenes</option><option value="characters">Character designs and prompts</option>
          </select>
          <button onClick={generate} disabled={loading} className="w-full rounded-xl bg-purple-600 px-5 py-4 font-bold text-white hover:bg-purple-500 disabled:opacity-50">{loading ? "Creating your BRASSAY plan..." : "Create movie plan"}</button>
          {error && <p className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-300">{error}</p>}
        </section>
        {result && <section className="mt-8 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-2xl font-bold text-purple-300">{result.title || "Your Movie"}</h2>
            {result.logline && <p className="mt-3 text-slate-300">{result.logline}</p>}
            {result.synopsis && <p className="mt-4 leading-7 text-slate-400">{result.synopsis}</p>}
            {result.notice && <p className="mt-4 text-xs text-emerald-300">{result.notice}</p>}
            <button onClick={() => copyText(JSON.stringify(result, null, 2))} className="mt-5 rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold">Copy all results</button>
          </div>
          {result.characters?.map((c, i) => <div key={i} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h3 className="text-lg font-bold">{c.name || `Character ${i + 1}`}</h3><p className="mt-2 text-slate-400">{c.description}</p>
            {c.prompt && <div className="mt-4 rounded-xl bg-slate-950 p-4"><p className="text-sm text-slate-300">{c.prompt}</p><button onClick={() => copyText(c.prompt || "")} className="mt-3 text-sm font-bold text-purple-400">Copy character prompt</button></div>}
          </div>)}
          {result.scenes?.map((s, i) => <div key={i} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h3 className="text-lg font-bold">Scene {i + 1}: {s.title || "Untitled"}</h3><p className="mt-2 text-slate-400">{s.description}</p>
            {s.prompt && <div className="mt-4 rounded-xl bg-slate-950 p-4"><p className="text-sm text-slate-300">{s.prompt}</p><button onClick={() => copyText(s.prompt || "")} className="mt-3 text-sm font-bold text-purple-400">Copy scene prompt</button></div>}
          </div>)}
        </section>}
        <InstantMovieMaker title={result?.title || "BRASSAY Original Movie"} idea={idea} genre={genre} style={style} scenes={result?.scenes || []} />
        <section className="mt-8 rounded-2xl border border-purple-800 bg-slate-900 p-5 text-center">
          <h2 className="text-xl font-bold text-purple-300">Customer credits</h2><p className="mt-2 text-sm text-slate-400">Credit purchasing is separate from the free built-in story planner. Only use checkout after studio payments are configured.</p>
          <button onClick={buyCredits} disabled={paymentLoading} className="mt-4 rounded-xl bg-purple-600 px-6 py-3 font-bold text-white disabled:opacity-50">{paymentLoading ? "Opening secure checkout..." : "Buy Credits with NardoPay"}</button>
          {paymentError && <p className="mt-3 text-sm text-red-300">{paymentError}</p>}
        </section>
        <section className="mt-8 rounded-2xl border border-purple-700 bg-slate-900 p-5">
          <div className="mb-5 text-center">
            <h2 className="text-xl font-bold text-purple-300">Your Production Workspace</h2>
            <p className="mt-2 text-sm text-slate-400">Import video clips, arrange your timeline, create optional audio, and export a combined WebM file.</p>
          </div>
          <ProductionStudio />
        </section>
        <footer className="mt-10 text-center text-xs text-slate-500">© {new Date().getFullYear()} BRASSAY STUDIOS. All rights reserved.</footer>
      </div>
    </main>
  );
}
