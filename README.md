
name: Build Brassay AI Movie Maker

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout project
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install dependencies
        run: npm install

      - name: Build application
        run: npm run build

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  min-height: 100%;
  background: #10101c;
  color: #ffffff;
  font-family: Arial, Helvetica, sans-serif;
}

body {
  min-height: 100vh;
}

main {
  width: 100%;
}

h1 {
  color: #a78bfa;
  font-weight: 800;
  letter-spacing: 2px;
}

h2,
h3 {
  color: #ffffff;
}

input,
textarea,
select {
  font-family: inherit;
  font-size: 16px;
}

button {
  transition: opacity 0.2s ease;
}

button:hover {
  opacity: 0.85;
}

button:active {
  transform: scale(0.98);
}

::placeholder {
  color: #b8b8c8;
}

section {
  margin-bottom: 25px;
}

@media (max-width: 600px) {
  main {
    padding: 15px !important;
  }

  section {
    width: 100%;
  }
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BRASSAY AI MOVIE MAKER",
  description:
    "Create amazing AI movies, anime characters, scenes and stories with BRASSAY STUDIOS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: 0,
          background: "#10101c",
          color: "white",
          fontFamily: "Arial, sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}

"use client";

import { useState } from "react";

export default function Page() {
  const [movieTitle, setMovieTitle] = useState("");
  const [story, setStory] = useState("");
  const [genre, setGenre] = useState("Anime");
  const [message, setMessage] = useState("");

  function createMovie() {
    if (!movieTitle.trim() || !story.trim()) {
      setMessage("Please enter your movie title and story.");
      return;
    }

    setMessage("Your movie project has been created! Add scenes to begin production.");
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#10101c",
      color: "white",
      padding: "25px",
      fontFamily: "Arial"
    }}>
      <h1 style={{color: "#a78bfa", textAlign: "center"}}>
        BRASSAY AI
      </h1>
      <h2 style={{textAlign: "center"}}>
        MOVIE MAKER 🎬
      </h2>

      <p style={{textAlign: "center", color: "#bbb"}}>
        Create your own amazing movies and anime stories.
      </p>

      <section style={{
        maxWidth: "550px",
        margin: "30px auto",
        background: "#202033",
        padding: "22px",
        borderRadius: "15px"
      }}>
        <h3>Create a New Movie</h3>

        <label>Movie Title</label>
        <input
          value={movieTitle}
          onChange={e => setMovieTitle(e.target.value)}
          placeholder="Enter movie title"
          style={inputStyle}
        />

        <label>Movie Genre</label>
        <select
          value={genre}
          onChange={e => setGenre(e.target.value)}
          style={inputStyle}
        >
          <option>Anime</option>
          <option>Action</option>
          <option>Adventure</option>
          <option>Fantasy</option>
          <option>Horror</option>
          <option>Science Fiction</option>
        </select>

        <label>Movie Story</label>
        <textarea
          value={story}
          onChange={e => setStory(e.target.value)}
          placeholder="Describe your movie story..."
          rows={5}
          style={inputStyle}
        />

        <button onClick={createMovie} style={buttonStyle}>
          Create Movie Project 🎥
        </button>

        {message && <p>{message}</p>}
      </section>

      <section style={{textAlign: "center"}}>
        <h3>Movie Production Studio</h3>
        <p>🎭 Character Creation</p>
        <p>🎬 Scene Planning</p>
        <p>🎙️ Voice Production</p>
        <p>✂️ Movie Editing</p>
        <p>📽️ Movie Export</p>
        <p style={{color: "#aaa"}}>
          BRASSAY STUDIOS © 2026
        </p>
      </section>
    </main>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  padding: "12px",
  margin: "10px 0 20px",
  borderRadius: "8px",
  border: "1px solid #555",
  background: "#303044",
  color: "white",
  boxSizing: "border-box" as const
};

const buttonStyle = {
  width: "100%",
  padding: "15px",
  borderRadius: "8px",
  border: "none",
  background: "#7c3aed",
  color: "white",
  fontWeight: "bold" as const,
  cursor: "pointer"
};
# Brassay AI Movie Maker

A full-stack Next.js starter that turns a movie idea into a five-scene storyboard. The current generator is a deterministic demo, so you can run the app without API keys. Add an AI provider to `app/api/generate/route.ts` when you're ready for real screenplay generation.

## Run locally

Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- Responsive movie-creation studio
- Prompt, genre, and film-length inputs
- Server-side `POST /api/generate` route with input validation
- Generated movie title, logline, and five storyboard scene cards
- No API keys required for the starter demo

## Make it AI-powered

The API route is the provider integration point. Add your preferred model SDK and store credentials in environment variables (never expose secrets in client-side code). Replace the deterministic response in `app/api/generate/route.ts` with a structured model call and validate the model's output before returning it. For generated video or images, connect a media provider and keep long-running jobs asynchronous.

## Deploy

Deploy to Vercel by importing this repository, or use any platform that supports Next.js. Set provider API keys in the host's environment settings after adding an AI integration.

## Scripts

- `npm run dev` — local development server
- `npm run build` — production build
- `npm start` — production server
