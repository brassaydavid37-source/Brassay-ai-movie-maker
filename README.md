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
