"use client";api/generate/route.ts"use client";

import { FormEvent, useState } from "react";

type Scene = { number: number; title: string; description: string; visual: string };
type Movie = { title: string; logline: string; genre: string; duration: string; scenes: Scene[]; note: string };

const genres = ["Adventure", "Sci-Fi", "Drama", "Comedy", "Thriller", "Fantasy"];

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [genre, setGenre] = useState("Adventure");
  const [duration, setDuration] = useState("Short film");
  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createMovie(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, genre, duration }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Something went wrong.");
      setMovie(result);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Couldn't create your movie. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Brassay home"><span className="brand-mark">B</span> brassay<span className="brand-ai">AI</span></a>
        <span className="topbar-note"><span className="live-dot" /> YOUR STORY STARTS HERE</span>
        <a className="github-link" href="https://github.com/brassaydavid37-source/Brassay-ai-movie-maker" target="_blank" rel="noreferrer">GitHub ↗</a>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span>✦</span> THE CREATIVE STUDIO FOR EVERYONE</div>
          <h1>Big-screen ideas.<br /><span>One little prompt.</span></h1>
          <p className="hero-description">Dream up a movie and let Brassay shape it into a cinematic story. Your imagination calls the shots.</p>
          <div className="feature-pills"><span>✳ Story-first</span><span>◈ Scene by scene</span><span>✦ Made for creators</span></div>
        </div>
        <div className="hero-art" aria-label="Abstract cinematic film artwork">
          <div className="sun-glow" /><div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="art-caption"><span>FRAME 001</span><span>THE UNKNOWN</span></div>
          <div className="film-strip"><i /><i /><i /><i /><i /><i /><i /><i /></div>
        </div>
      </section>

      <section className="studio-grid" aria-label="Movie creation studio">
        <form className="prompt-card" onSubmit={createMovie}>
          <div className="card-heading"><div><div className="step-label">01 / THE SPARK</div><h2>What’s your movie about?</h2></div><span className="heading-icon">✧</span></div>
          <label className="sr-only" htmlFor="movie-prompt">Describe your movie idea</label>
          <textarea id="movie-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="A lighthouse keeper discovers that the stars are disappearing one by one..." maxLength={1000} required minLength={10} />
          <div className="textarea-footer"><span>Start with a character, a world, or a what-if.</span><span>{prompt.length}/1000</span></div>
          <div className="field-label">PICK A GENRE</div>
          <div className="genre-list" role="group" aria-label="Movie genre">
            {genres.map((item) => <button className={`genre-chip ${genre === item ? "selected" : ""}`} type="button" key={item} onClick={() => setGenre(item)} aria-pressed={genre === item}>{item}</button>)}
          </div>
          <label className="field-label duration-label" htmlFor="duration">FILM LENGTH</label>
          <select id="duration" value={duration} onChange={(event) => setDuration(event.target.value)}><option>Short film</option><option>Feature film</option><option>Series pilot</option></select>
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="create-button" type="submit" disabled={loading}>{loading ? <><span className="spinner" /> Building your story…</> : <>Make my movie <span>↗</span></>}</button>
          <p className="privacy-note">✦ Your ideas are yours. Always.</p>
        </form>

        <section className="story-card" aria-live="polite">
          {movie ? <>
            <div className="story-topline"><span className="step-label">YOUR STORYBOARD</span><span className="draft-badge">✦ FIRST DRAFT</span></div>
            <div className="movie-summary"><div className="movie-meta">{movie.genre.toUpperCase()} <span>·</span> {movie.duration.toUpperCase()}</div><h2>{movie.title}</h2><p>{movie.logline}</p></div>
            <div className="scene-list">{movie.scenes.map((scene) => <article className="scene-row" key={scene.number}><div className="scene-number">{String(scene.number).padStart(2, "0")}</div><div><h3>{scene.title}</h3><p>{scene.description}</p><span className="visual-prompt">✧ {scene.visual}</span></div></article>)}</div>
            <p className="demo-note">{movie.note}</p>
          </> : <div className="empty-state"><div className="empty-illustration"><div className="empty-sun" /><span>✦</span><div className="empty-horizon" /></div><div className="step-label">02 / THE BIG SCREEN</div><h2>Your storyboard awaits.</h2><p>Every great movie begins with an idea. Share yours, and your first scene is just a click away.</p><div className="empty-footer"><span>✧</span> READY WHEN YOU ARE</div></div>}
        </section>
      </section>
      <footer className="footer"><span>BRASSAY AI MOVIE MAKER</span><span>MADE FOR THE STORIES ONLY YOU CAN TELL ✦</span></footer>
    </main>
  );
}
