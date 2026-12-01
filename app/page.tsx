
"use client";

import { useState } from "react";

type Scene = {
  title: string;
  description: string;
  visual_prompt: string;
};

export default function Home() {
  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState("Anime");
  const [duration, setDuration] = useState("30");
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateMovie(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setScenes([]);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, genre, duration }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Generation failed. Please try again.");
      }

      setScenes(data.scenes || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <h2>BRASSAY STUDIOS</h2>
        <span>AI MOVIE MAKER</span>
      </header>

      <section className="hero">
        <p>YOUR STORY STARTS HERE</p>
        <h1>Make your movie magic.</h1>
        <p>
          Turn your imagination into a cinematic story with Brassay AI Movie
          Maker.
        </p>
      </section>

      <section className="studio-grid">
        <form className="prompt-card" onSubmit={generateMovie}>
          <h2>Create your movie</h2>

          <label htmlFor="idea">What is your movie about?</label>
          <textarea
            id="idea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Describe your movie idea..."
            required
            rows={5}
          />

          <label htmlFor="genre">Choose a genre</label>
          <select
            id="genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          >
            {[
              "Action",
              "Adventure",
              "Anime",
              "Fantasy",
              "Horror",
              "Sci-Fi",
              "Supernatural",
              "Drama",
            ].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label htmlFor="duration">Movie length</label>
          <select
            id="duration"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          >
            {["5", "10", "15", "30", "60"].map((item) => (
              <option key={item} value={item}>
                {item} minutes
              </option>
            ))}
          </select>

          <button type="submit" disabled={loading}>
            {loading ? "Creating your story..." : "Generate my movie"}
          </button>

          {error && <p role="alert">{error}</p>}
        </form>

        <div className="story-card">
          <h2>Your movie scenes</h2>
          {scenes.length === 0 && (
            <p>Your generated scenes will appear here.</p>
          )}

          {scenes.map((scene, index) => (
            <article key={index}>
              <h3>
                Scene {index + 1}: {scene.title}
              </h3>
              <p>{scene.description}</p>
              <p>
                <strong>Visual prompt:</strong> {scene.visual_prompt}
              </p>
            </article>
          ))}
        </div>
      </section>

      <footer>© BRASSAY STUDIOS</footer>
    </main>
  );
}
