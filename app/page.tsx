
"use client";

import { useState } from "react";

type Character = {
  name?: string;
  description?: string;
  prompt?: string;
};

type MovieResult = {
  title?: string;
  logline?: string;
  synopsis?: string;
  characters?: Character[];
  scenes?: Array<{
    title?: string;
    description?: string;
    prompt?: string;
  }>;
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

  async function generate() {
    if (!idea.trim()) {
      setError("Please enter your movie idea first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          idea,
          genre,
          style,
          duration,
          mode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Generation failed.");
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function buyCredits() {
    setPaymentLoading(true);
    setPaymentError("");
    try {
      const response = await fetch("/api/nardopay", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.url) {
        throw new Error(data.error || "Could not create a NardoPay checkout link.");
      }
      window.location.href = data.url;
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "Payment setup failed.");
    } finally {
      setPaymentLoading(false);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied!");
    } catch {
      alert("Copy failed. Please select and copy the text.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 text-center">
          <p className="mb-2 text-sm font-bold tracking-[0.3em] text-purple-400">
            BRASSAY STUDIOS
          </p>
          <h1 className="text-3xl font-black sm:text-5xl">
            BRASSAY AI MOVIE MAKER
          </h1>
          <p className="mt-3 text-slate-400">
            Turn your imagination into a movie concept.
          </p>
          <a href="/owner" className="mt-3 inline-block text-sm font-semibold text-purple-300 underline">
            Studio owner sign-in
          </a>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl sm:p-7">
          <h2 className="mb-5 text-xl font-bold">
            Create your movie
          </h2>

          <label className="mb-2 block text-sm font-semibold">
            Movie idea
          </label>
          <textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Describe the movie you want to create..."
            rows={5}
            className="mb-5 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-white outline-none focus:border-purple-500"
          />

          <div className="mb-5">
            <label className="mb-2 block text-sm font-semibold">
              Movie visual style
            </label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
            >
              <option value="hollywood">Hollywood realistic human film</option>
              <option value="anime">Professional Japanese anime film</option>
            </select>
            <p className="mt-2 text-xs text-slate-400">
              Choose the visual style for this movie. Professional cinematic quality is the standard for both.
            </p>
          </div>

          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Genre
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
              >
                <option>Anime</option>
                <option>Action</option>
                <option>Adventure</option>
                <option>Fantasy</option>
                <option>Horror</option>
                <option>Science Fiction</option>
                <option>Romance</option>
                <option>Comedy</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Movie length
              </label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
              >
                <option>1 minute</option>
                <option>5 minutes</option>
                <option>10 minutes</option>
                <option>15 minutes</option>
                <option>30 minutes</option>
                <option>60 minutes</option>
              </select>
            </div>
          </div>

          <label className="mb-2 block text-sm font-semibold">
            What do you want to generate?
          </label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="mb-6 w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          >
            <option value="movie">Movie story and scenes</option>
            <option value="characters">Character designs and prompts</option>
          </select>

          <button
            onClick={generate}
            disabled={loading}
            className="w-full rounded-xl bg-purple-600 px-5 py-4 font-bold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating..." : "Generate with AI"}
          </button>

          {error && (
            <p className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-300">
              {error}
            </p>
          )}
        </section>

        {result && (
          <section className="mt-8 space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <h2 className="text-2xl font-bold text-purple-300">
                {result.title || "Your Movie"}
              </h2>

              {result.logline && (
                <p className="mt-3 text-slate-300">
                  {result.logline}
                </p>
              )}

              {result.synopsis && (
                <p className="mt-4 leading-7 text-slate-400">
                  {result.synopsis}
                </p>
              )}

              <button
                onClick={() =>
                  copyText(JSON.stringify(result, null, 2))
                }
                className="mt-5 rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold"
              >
                Copy all results
              </button>
            </div>

            {result.characters?.map((character, index) => (
              <div
                key={index}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >
                <h3 className="text-lg font-bold">
                  {character.name || `Character ${index + 1}`}
                </h3>
                {character.description && (
                  <p className="mt-2 text-slate-400">
                    {character.description}
                  </p>
                )}
                {character.prompt && (
                  <div className="mt-4 rounded-xl bg-slate-950 p-4">
                    <p className="text-sm text-slate-300">
                      {character.prompt}
                    </p>
                    <button
                      onClick={() => copyText(character.prompt || "")}
                      className="mt-3 text-sm font-bold text-purple-400"
                    >
                      Copy character prompt
                    </button>
                  </div>
                )}
              </div>
            ))}

            {result.scenes?.map((scene, index) => (
              <div
                key={index}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >
                <h3 className="text-lg font-bold">
                  Scene {index + 1}: {scene.title || "Untitled"}
                </h3>
                {scene.description && (
                  <p className="mt-2 text-slate-400">
                    {scene.description}
                  </p>
                )}
                {scene.prompt && (
                  <div className="mt-4 rounded-xl bg-slate-950 p-4">
                    <p className="text-sm text-slate-300">
                      {scene.prompt}
                    </p>
                    <button
                      onClick={() => copyText(scene.prompt || "")}
                      className="mt-3 text-sm font-bold text-purple-400"
                    >
                      Copy scene prompt
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        <section className="mt-8 rounded-2xl border border-purple-800 bg-slate-900 p-5 text-center">
          <h2 className="text-xl font-bold text-purple-300">Need more movie credits?</h2>
          <p className="mt-2 text-sm text-slate-400">
            Buy more credits securely through BRASSAY STUDIOS.
          </p>
          <button
            onClick={buyCredits}
            disabled={paymentLoading}
            className="mt-4 inline-block rounded-xl bg-purple-600 px-6 py-3 font-bold text-white hover:bg-purple-500 disabled:opacity-50"
          >
            {paymentLoading ? "Opening secure checkout..." : "Buy Credits with NardoPay"}
          </button>
          {paymentError && (
            <p className="mt-3 text-sm text-red-300">{paymentError}</p>
          )}
        </section>

        <section className="mt-8 rounded-2xl border border-purple-700 bg-slate-900 p-5 text-center">
          <h2 className="text-xl font-bold text-purple-300">Movie Production Studio</h2>
          <p className="mt-2 text-sm text-slate-400">Generate character voices and organize your video clips.</p>
          <a href="/studio" className="mt-4 inline-block rounded-xl bg-purple-600 px-6 py-3 font-bold text-white">Open Production Studio</a>
        </section>

        <footer className="mt-10 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} BRASSAY STUDIOS. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
