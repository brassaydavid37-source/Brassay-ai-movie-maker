"use client";

import { useState } from "react";
import InstantMovieMaker from "@/app/components/instant-movie-maker";
import { supabase } from "@/lib/supabase-browser";

type Scene = { title?: string; description?: string; prompt?: string };
type Plan = { title?: string; logline?: string; synopsis?: string; scenes?: Scene[]; notice?: string };

export default function IndependentEnginePage() {
  const [idea, setIdea] = useState("");
  const [style, setStyle] = useState("hollywood");
  const [genre, setGenre] = useState("Action");
  const [duration, setDuration] = useState("5 minutes");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function createPlan() {
    if (idea.trim().length < 10) {
      setError("Please describe your movie idea in at least 10 characters.");
      return;
    }
    setBusy(true);
    setError("");
    setPlan(null);
    try {
      if (!supabase) throw new Error("Studio sign-in is not configured. Please contact the studio owner.");
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please sign in through Studio owner access before creating a plan.");
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + session.access_token,
        },
        body: JSON.stringify({ idea, style, genre, duration, mode: "movie" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "BRASSAY could not create the plan.");
      setPlan(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 text-center">
          <p className="text-sm font-bold tracking-[0.3em] text-purple-400">BRASSAY STUDIOS</p>
          <h1 className="mt-2 text-3xl font-black sm:text-5xl">BRASSAY INDEPENDENT ENGINE</h1>
          <p className="mt-3 text-slate-300">A local-first movie planning and animation workspace.</p>
          <p className="mt-3 rounded-xl border border-emerald-800 bg-emerald-950/50 p-3 text-sm text-emerald-200">
            No OpenAI key, RunPod account, paid AI API, or studio sign-in is required for this built-in planning and animatic workflow.
          </p>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
          <h2 className="text-xl font-bold">Create your movie plan</h2>
          <label className="mt-5 block text-sm font-semibold">Movie idea</label>
          <textarea value={idea} onChange={e => setIdea(e.target.value)} rows={5} maxLength={1200}
            placeholder="Describe the story you want BRASSAY to create..."
            className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-white" />
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-semibold">Visual style
              <select value={style} onChange={e => setStyle(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3">
                <option value="hollywood">Hollywood realistic</option>
                <option value="anime">Japanese 2D anime</option>
              </select>
            </label>
            <label className="text-sm font-semibold">Genre
              <select value={genre} onChange={e => setGenre(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3">
                {["Action","Adventure","Fantasy","Horror","Science Fiction","Romance","Comedy"].map(v => <option key={v}>{v}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Planned length
              <select value={duration} onChange={e => setDuration(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3">
                {["1 minute","5 minutes","10 minutes","15 minutes","30 minutes","60 minutes"].map(v => <option key={v}>{v}</option>)}
              </select>
            </label>
          </div>
          <button onClick={createPlan} disabled={busy || !idea.trim()} className="mt-6 w-full rounded-xl bg-purple-600 px-5 py-4 font-bold disabled:opacity-50">
            {busy ? "BRASSAY is preparing your plan..." : "CREATE MOVIE PLAN"}
          </button>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</p>}
        </section>

        {plan && <section className="mt-7 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-2xl font-bold text-purple-300">{plan.title || "Your BRASSAY Movie"}</h2>
            {plan.logline && <p className="mt-3 text-slate-200">{plan.logline}</p>}
            {plan.synopsis && <p className="mt-3 leading-7 text-slate-400">{plan.synopsis}</p>}
            {plan.notice && <p className="mt-3 text-xs text-emerald-300">{plan.notice}</p>}
          </div>
          {plan.scenes?.map((scene, i) => <article key={i} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <h3 className="font-bold">Scene {i + 1}: {scene.title || "Untitled"}</h3>
            <p className="mt-2 text-sm text-slate-300">{scene.description}</p>
            {scene.prompt && <details className="mt-3"><summary className="cursor-pointer text-sm text-purple-300">View production prompt</summary><p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">{scene.prompt}</p></details>}
          </article>)}
        </section>}

        <InstantMovieMaker title={plan?.title || "BRASSAY Original Movie"} idea={idea} genre={genre} style={style} scenes={plan?.scenes || []} />
        <p className="mt-8 text-center text-xs text-slate-500">BRASSAY local renderer creates a short animated animatic, not photorealistic AI footage. Advanced AI video models are a later engine milestone.</p>
        <a href="/" className="mt-5 block text-center text-sm text-purple-300 underline">Return to BRASSAY AI Movie Maker</a>
      </div>
    </main>
  );
}
