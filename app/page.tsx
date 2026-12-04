"use client";

import { useState } from "react";

type Character = {
  name?: string;
  role?: string;
  description?: string;
  appearance?: string;
  personality?: string;
  prompt?: string;
};
type Scene = {
  title?: string;
  description?: string;
  dialogue?: string;
  visual_prompt?: string;
  prompt?: string;
};
type MovieResult = {
  title?: string;
  logline?: string;
  synopsis?: string;
  characters?: Character[];
  scenes?: Scene[];
  genre?: string;
  duration?: string;
  mode?: string;
};

export default function Home() {
  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState("Anime");
  const [duration, setDuration] = useState("30 minutes");
  const [mode, setMode] = useState("movie");
  const [result, setResult] = useState<MovieResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [chatPrompt, setChatPrompt] = useState("");
  const [chatReply, setChatReply] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  async function generate() {
    if (idea.trim().length < 10) {
      setError("Describe your movie idea in at least 10 characters.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, genre, duration, mode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Generation failed.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function askAssistant() {
    if (!chatPrompt.trim()) return;
    setChatLoading(true);
    setChatReply("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: chatPrompt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Assistant request failed.");
      setChatReply(data.result || "No response was returned.");
    } catch (err) {
      setChatReply(err instanceof Error ? err.message : "The assistant is unavailable.");
    } finally {
      setChatLoading(false);
    }
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      alert("Copied to clipboard.");
    } catch {
      alert("Copy was unavailable. Please select the text and copy it.");
    }
  }

  return (
    <main className="min-h-screen bg-[#10101c] px-4 py-7 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 text-center">
          <p className="mb-2 text-xs font-bold tracking-[0.35em] text-violet-400">BRASSAY STUDIOS</p>
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">BRASSAY AI MOVIE MAKER</h1>
          <p className="mt-3 text-sm text-slate-400">Your mobile-friendly AI pre-production studio.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-slate-300">
            {["Story development", "Anime characters", "Scene prompts", "GPT assistant"].map((item) =>
              <span key={item} className="rounded-full border border-slate-700 px-3 py-1.5">{item}</span>
            )}
          </div>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl sm:p-7">
          <div className="mb-5">
            <p className="text-xs font-semibold tracking-widest text-violet-400">01 / PROJECT SETUP</p>
            <h2 className="mt-1 text-xl font-bold">Create your movie</h2>
          </div>
          <label htmlFor="idea" className="mb-2 block text-sm font-semibold">Movie idea</label>
          <textarea id="idea" value={idea} onChange={(e) => setIdea(e.target.value)}
            placeholder="Example: Seven teenagers discover ancient spirits hidden beneath their city..."
            rows={5} maxLength={8000}
            className="mb-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-base text-white outline-none focus:border-violet-500" />
          <p className="mb-5 text-right text-xs text-slate-500">{idea.length}/8000</p>

          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="genre" className="mb-2 block text-sm font-semibold">Genre</label>
              <select id="genre" value={genre} onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white">
                {["Anime", "Action", "Adventure", "Fantasy", "Horror", "Science Fiction", "Romance", "Comedy", "Supernatural"].map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="duration" className="mb-2 block text-sm font-semibold">Target movie length</label>
              <select id="duration" value={duration} onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white">
                {["1 minute", "5 minutes", "10 minutes", "15 minutes", "30 minutes", "60 minutes"].map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <label htmlFor="mode" className="mb-2 block text-sm font-semibold">Production task</label>
          <select id="mode" value={mode} onChange={(e) => setMode(e.target.value)}
            className="mb-5 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white">
            <option value="movie">Story, screenplay outline and six scenes</option>
            <option value="characters">Cast and character design prompts</option>
          </select>
          <button onClick={generate} disabled={loading}
            className="w-full rounded-xl bg-violet-600 px-5 py-4 font-bold text-white transition hover:bg-violet-500 disabled:cursor-wait disabled:opacity-60">
            {loading ? "Creating your project..." : "Generate with GPT"}
          </button>
          {error && <p role="alert" className="mt-4 rounded-lg border border-red-900 bg-red-950 p-3 text-sm text-red-200">{error}</p>}
        </section>

        {result && <section className="mt-7 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
            <p className="text-xs font-semibold tracking-widest text-violet-400">02 / GENERATED PROJECT</p>
            <h2 className="mt-2 text-2xl font-black">{result.title || "Your project"}</h2>
            {result.logline && <p className="mt-3 text-slate-300">{result.logline}</p>}
            {result.synopsis && <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-400">{result.synopsis}</p>}
            <p className="mt-4 text-xs text-slate-500">{result.genre} · {result.duration}</p>
            <button onClick={() => copyText(JSON.stringify(result, null, 2))} className="mt-4 rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold">Copy complete project</button>
          </div>

          {result.characters?.map((character, index) => {
            const prompt = character.prompt || "";
            return <article key={character.name || index} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-xs font-semibold tracking-widest text-violet-400">CHARACTER {index + 1}</p>
              <h3 className="mt-1 text-lg font-bold">{character.name || "Unnamed character"}</h3>
              {character.role && <p className="text-sm text-violet-300">{character.role}</p>}
              {character.description && <p className="mt-3 text-sm text-slate-300">{character.description}</p>}
              {character.appearance && <p className="mt-2 text-sm text-slate-400"><strong>Appearance:</strong> {character.appearance}</p>}
              {character.personality && <p className="mt-2 text-sm text-slate-400"><strong>Personality:</strong> {character.personality}</p>}
              {prompt && <div className="mt-4 rounded-xl bg-slate-950 p-4"><p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{prompt}</p><button onClick={() => copyText(prompt)} className="mt-3 text-sm font-bold text-violet-300">Copy image prompt</button></div>}
            </article>;
          })}

          {result.scenes?.map((scene, index) => {
            const prompt = scene.visual_prompt || scene.prompt || "";
            return <article key={scene.title || index} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-xs font-semibold tracking-widest text-violet-400">SCENE {String(index + 1).padStart(2, "0")}</p>
              <h3 className="mt-1 text-lg font-bold">{scene.title || "Untitled scene"}</h3>
              {scene.description && <p className="mt-2 text-sm leading-6 text-slate-300">{scene.description}</p>}
              {scene.dialogue && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-400"><strong>Dialogue:</strong> {scene.dialogue}</p>}
              {prompt && <div className="mt-4 rounded-xl bg-slate-950 p-4"><p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{prompt}</p><button onClick={() => copyText(prompt)} className="mt-3 text-sm font-bold text-violet-300">Copy video prompt</button></div>}
            </article>;
          })}
        </section>}

        <section className="mt-7 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-widest text-violet-400">03 / STUDIO ASSISTANT</p>
          <h2 className="mt-1 text-xl font-bold">Ask the GPT production assistant</h2>
          <p className="mt-2 text-sm text-slate-400">Get help with scripts, dialogue, shot lists, character ideas and prompts.</p>
          <textarea value={chatPrompt} onChange={(e) => setChatPrompt(e.target.value)} rows={3} maxLength={8000}
            placeholder="Ask your production assistant..." className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-base text-white outline-none focus:border-violet-500" />
          <button onClick={askAssistant} disabled={chatLoading || !chatPrompt.trim()}
            className="mt-3 w-full rounded-xl border border-violet-500 px-4 py-3 font-semibold text-violet-200 hover:bg-violet-950 disabled:opacity-50">
            {chatLoading ? "Thinking..." : "Ask assistant"}
          </button>
          {chatReply && <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-950 p-4 text-sm leading-7 text-slate-300">{chatReply}<button onClick={() => copyText(chatReply)} className="mt-3 block font-bold text-violet-300">Copy answer</button></div>}
        </section>

        <footer className="mt-8 pb-4 text-center text-xs text-slate-500">BRASSAY STUDIOS © {new Date().getFullYear()} · AI pre-production tools</footer>
      </div>
    </main>
  );
}
