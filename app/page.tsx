
"use client";

import { useState } from "react";

type Character = {
  name: string;
  role: string;
  age?: string;
  personality: string;
  appearance: string;
  costume: string;
  abilities: string;
  image_prompt: string;
};

type Scene = {
  title: string;
  description: string;
  dialogue: string;
  visual_prompt: string;
};

type MovieResult = {
  title?: string;
  logline?: string;
  characters?: Character[];
  scenes?: Scene[];
};

export default function Home() {
  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState("Anime");
  const [duration, setDuration] = useState("30");
  const [movie, setMovie] = useState<MovieResult | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  async function generate(mode: "movie" | "characters") {
    if (idea.trim().length < 10) {
      setError("Please enter at least 10 characters.");
      return;
    }

    setLoading(mode);
    setError("");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, genre, duration, mode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Generation failed.");
      }

      if (mode === "characters") {
        setCharacters(data.characters || []);
      } else {
        setMovie(data);
        setCharacters(data.characters || []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading("");
    }
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Copy failed. Please copy the text manually.");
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
          Build your story, design your cast,
          and create cinematic scene prompts.
        </p>
      </section>

      <section className="studio-grid">
        <form
          className="prompt-card"
          onSubmit={(event) => {
            event.preventDefault();
            generate("movie");
          }}
        >
          <h2>Create your movie</h2>

          <label htmlFor="idea">What is your movie about?</label>
          <textarea
            id="idea"
            value={idea}
            onChange={(event) => setIdea(event.target.value)}
            placeholder="Describe your hero, story and world..."
            required
            rows={6}
          />

          <label htmlFor="genre">Choose a genre</label>
          <select
            id="genre"
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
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
            onChange={(event) => setDuration(event.target.value)}
          >
            {["5", "10", "15", "30", "60"].map((item) => (
              <option key={item} value={item}>
                {item} minutes
              </option>
            ))}
          </select>

          <button type="submit" disabled={Boolean(loading)}>
            {loading === "movie"
              ? "Creating movie..."
              : "Generate movie + scenes"}
          </button>

          <button
            type="button"
            className="secondary-button"
            disabled={Boolean(loading)}
            onClick={() => generate("characters")}
          >
            {loading === "characters"
              ? "Designing characters..."
              : "Generate characters only"}
          </button>

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <p className="helper-text">
            AI generation uses your server-side OpenAI API key
            and may incur API charges.
          </p>
        </form>

        <div className="story-card">
          <h2>Your production workspace</h2>

          {!movie && characters.length === 0 && (
            <p>
              Your characters and movie scenes will appear here.
            </p>
          )}

          {movie && (
            <section className="result-section">
              <p className="eyebrow">MOVIE PROJECT</p>
              <h2>{movie.title}</h2>
              <p>{movie.logline}</p>
            </section>
          )}

          {characters.length > 0 && (
            <section className="result-section">
              <h2>Character designs</h2>

              {characters.map((character, index) => (
                <article
                  className="result-item"
                  key={`${character.name}-${index}`}
                >
                  <h3>
                    {character.name}
                    {character.age ? ` · ${character.age}` : ""}
                  </h3>
                  <p><strong>Role:</strong> {character.role}</p>
                  <p><strong>Personality:</strong> {character.personality}</p>
                  <p><strong>Appearance:</strong> {character.appearance}</p>
                  <p><strong>Costume:</strong> {character.costume}</p>
                  <p><strong>Abilities:</strong> {character.abilities}</p>
                  <p><strong>Image prompt:</strong> {character.image_prompt}</p>

                  <button
                    type="button"
                    className="copy-button"
                    onClick={() => copyText(character.image_prompt)}
                  >
                    Copy image prompt
                  </button>
                </article>
              ))}
            </section>
          )}

          {movie?.scenes && (
            <section className="result-section">
              <h2>Movie storyboard</h2>

              {movie.scenes.map((scene, index) => (
                <article
                  className="result-item"
                  key={`${scene.title}-${index}`}
                >
                  <h3>
                    Scene {index + 1}: {scene.title}
                  </h3>
                  <p>{scene.description}</p>
                  <p><strong>Dialogue:</strong> {scene.dialogue}</p>
                  <p><strong>Visual prompt:</strong> {scene.visual_prompt}</p>

                  <button
                    type="button"
                    className="copy-button"
                    onClick={() => copyText(scene.visual_prompt)}
                  >
                    Copy scene prompt
                  </button>
                </article>
              ))}
            </section>
          )}
        </div>
      </section>

      <footer>
        © BRASSAY STUDIOS · AI MOVIE MAKER
      </footer>
    </main>
  );
}

"use client";

import { useState } from "react";

type Character = {
  name: string;
  role: string;
  age?: string;
  personality: string;
  appearance: string;
  costume: string;
  abilities: string;
  image_prompt: string;
};

type Scene = {
  title: string;
  description: string;
  dialogue: string;
  visual_prompt: string;
};

type MovieResult = {
  title?: string;
  logline?: string;
  characters?: Character[];
  scenes?: Scene[];
};

export default function Home() {
  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState("Anime");
  const [duration, setDuration] = useState("30");
  const [movie, setMovie] = useState<MovieResult | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  async function generate(mode: "movie" | "characters") {
    if (idea.trim().length < 10) {
      setError("Please describe your movie idea using at least 10 characters.");
      return;
    }

    setLoading(mode);
    setError("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, genre, duration, mode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Generation failed. Please try again.");

      if (mode === "characters") {
        setCharacters(data.characters || []);
      } else {
        setMovie(data);
        setCharacters(data.characters || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading("");
    }
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Copy was blocked by your browser. You can select and copy the prompt manually.");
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
        <p>Build your story, design your cast, and create cinematic scene prompts.</p>
      </section>

      <section className="studio-grid">
        <form className="prompt-card" onSubmit={(event) => { event.preventDefault(); generate("movie"); }}>
          <h2>Create your movie</h2>
          <label htmlFor="idea">What is your movie about?</label>
          <textarea
            id="idea"
            value={idea}
            onChange={(event) => setIdea(event.target.value)}
            placeholder="Describe your hero, the problem, the world, and how the story should end..."
            required
            rows={6}
          />

          <label htmlFor="genre">Choose a genre</label>
          <select id="genre" value={genre} onChange={(event) => setGenre(event.target.value)}>
            {["Action", "Adventure", "Anime", "Fantasy", "Horror", "Sci-Fi", "Supernatural", "Drama"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label htmlFor="duration">Movie length</label>
          <select id="duration" value={duration} onChange={(event) => setDuration(event.target.value)}>
            {["5", "10", "15", "30", "60"].map((item) => (
              <option key={item} value={item}>{item} minutes</option>
            ))}
          </select>

          <button type="submit" disabled={Boolean(loading)}>
            {loading === "movie" ? "Creating your movie..." : "Generate movie + scenes"}
          </button>
          <button type="button" className="secondary-button" disabled={Boolean(loading)} onClick={() => generate("characters")}>
            {loading === "characters" ? "Designing characters..." : "Generate characters only"}
          </button>
          {error && <p className="error-message" role="alert">{error}</p>}
          <p className="helper-text">AI generation uses your server-side OpenAI API key and may incur API charges.</p>
        </form>

        <div className="story-card">
          <h2>Your production workspace</h2>
          {!movie && characters.length === 0 && <p>Your characters and movie scenes will appear here after generation.</p>}

          {movie && (
            <section className="result-section">
              <p className="eyebrow">MOVIE PROJECT</p>
              <h2>{movie.title}</h2>
              <p>{movie.logline}</p>
            </section>
          )}

          {characters.length > 0 && (
            <section className="result-section">
              <h2>Character designs</h2>
              {characters.map((character, index) => (
                <article className="result-item" key={`${character.name}-${index}`}>
                  <h3>{character.name} {character.age ? `· ${character.age}` : ""}</h3>
                  <p><strong>Role:</strong> {character.role}</p>
                  <p><strong>Personality:</strong> {character.personality}</p>
                  <p><strong>Appearance:</strong> {character.appearance}</p>
                  <p><strong>Costume:</strong> {character.costume}</p>
                  <p><strong>Abilities:</strong> {character.abilities}</p>
                  <p><strong>Image prompt:</strong> {character.image_prompt}</p>
                  <button type="button" className="copy-button" onClick={() => copyText(character.image_prompt)}>Copy image prompt</button>
                </article>
              ))}
            </section>
          )}

          {movie?.scenes && (
            <section className="result-section">
              <h2>Six-scene storyboard</h2>
              {movie.scenes.map((scene, index) => (
                <article className="result-item" key={`${scene.title}-${index}`}>
                  <h3>Scene {index + 1}: {scene.title}</h3>
                  <p>{scene.description}</p>
                  <p><strong>Dialogue:</strong> {scene.dialogue}</p>
                  <p><strong>Visual prompt:</strong> {scene.visual_prompt}</p>
                  <button type="button" className="copy-button" onClick={() => copyText(scene.visual_prompt)}>Copy scene prompt</button>
                </article>
              ))}
            </section>
          )}
        </div>
      </section>

      <footer>© BRASSAY STUDIOS · Character and scene prompts are ready for your chosen image/video tools.</footer>
    </main>
  );
}
"use client";

import { useState } from "react";

type Character = {
  name: string;
  role: string;
  age?: string;
  personality: string;
  appearance: string;
  costume: string;
  abilities: string;
  image_prompt: string;
};

type Scene = {
  title: string;
  description: string;
  dialogue: string;
  visual_prompt: string;
};

type MovieResult = {
  title?: string;
  logline?: string;
  characters?: Character[];
  scenes?: Scene[];
};

export default function Home() {
  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState("Anime");
  const [duration, setDuration] = useState("30");
  const [movie, setMovie] = useState<MovieResult | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  async function generate(mode: "movie" | "characters") {
    if (idea.trim().length < 10) {
      setError("Please describe your movie idea using at least 10 characters.");
      return;
    }

    setLoading(mode);
    setError("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, genre, duration, mode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Generation failed. Please try again.");

      if (mode === "characters") {
        setCharacters(data.characters || []);
      } else {
        setMovie(data);
        setCharacters(data.characters || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading("");
    }
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Copy was blocked by your browser. You can select and copy the prompt manually.");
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
        <p>Build your story, design your cast, and create cinematic scene prompts.</p>
      </section>

      <section className="studio-grid">
        <form className="prompt-card" onSubmit={(event) => { event.preventDefault(); generate("movie"); }}>
          <h2>Create your movie</h2>
          <label htmlFor="idea">What is your movie about?</label>
          <textarea
            id="idea"
            value={idea}
            onChange={(event) => setIdea(event.target.value)}
            placeholder="Describe your hero, the problem, the world, and how the story should end..."
            required
            rows={6}
          />

          <label htmlFor="genre">Choose a genre</label>
          <select id="genre" value={genre} onChange={(event) => setGenre(event.target.value)}>
            {["Action", "Adventure", "Anime", "Fantasy", "Horror", "Sci-Fi", "Supernatural", "Drama"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label htmlFor="duration">Movie length</label>
          <select id="duration" value={duration} onChange={(event) => setDuration(event.target.value)}>
            {["5", "10", "15", "30", "60"].map((item) => (
              <option key={item} value={item}>{item} minutes</option>
            ))}
          </select>

          <button type="submit" disabled={Boolean(loading)}>
            {loading === "movie" ? "Creating your movie..." : "Generate movie + scenes"}
          </button>
          <button type="button" className="secondary-button" disabled={Boolean(loading)} onClick={() => generate("characters")}>
            {loading === "characters" ? "Designing characters..." : "Generate characters only"}
          </button>
          {error && <p className="error-message" role="alert">{error}</p>}
          <p className="helper-text">AI generation uses your server-side OpenAI API key and may incur API charges.</p>
        </form>

        <div className="story-card">
          <h2>Your production workspace</h2>
          {!movie && characters.length === 0 && <p>Your characters and movie scenes will appear here after generation.</p>}

          {movie && (
            <section className="result-section">
              <p className="eyebrow">MOVIE PROJECT</p>
              <h2>{movie.title}</h2>
              <p>{movie.logline}</p>
            </section>
          )}

          {characters.length > 0 && (
            <section className="result-section">
              <h2>Character designs</h2>
              {characters.map((character, index) => (
                <article className="result-item" key={`${character.name}-${index}`}>
                  <h3>{character.name} {character.age ? `· ${character.age}` : ""}</h3>
                  <p><strong>Role:</strong> {character.role}</p>
                  <p><strong>Personality:</strong> {character.personality}</p>
                  <p><strong>Appearance:</strong> {character.appearance}</p>
                  <p><strong>Costume:</strong> {character.costume}</p>
                  <p><strong>Abilities:</strong> {character.abilities}</p>
                  <p><strong>Image prompt:</strong> {character.image_prompt}</p>
                  <button type="button" className="copy-button" onClick={() => copyText(character.image_prompt)}>Copy image prompt</button>
                </article>
              ))}
            </section>
          )}

          {movie?.scenes && (
            <section className="result-section">
              <h2>Six-scene storyboard</h2>
              {movie.scenes.map((scene, index) => (
                <article className="result-item" key={`${scene.title}-${index}`}>
                  <h3>Scene {index + 1}: {scene.title}</h3>
                  <p>{scene.description}</p>
                  <p><strong>Dialogue:</strong> {scene.dialogue}</p>
                  <p><strong>Visual prompt:</strong> {scene.visual_prompt}</p>
                  <button type="button" className="copy-button" onClick={() => copyText(scene.visual_prompt)}>Copy scene prompt</button>
                </article>
              ))}
            </section>
          )}
        </div>
      </section>

      <footer>© BRASSAY STUDIOS · Character and scene prompts are ready for your chosen image/video tools.</footer>
    </main>
  );
}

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
