# BRASSAY AI MOVIE MAKER

A mobile-friendly AI pre-production studio by BRASSAY STUDIOS. Turn an idea into a movie concept, character-design prompts, a six-scene storyboard, and production guidance.

## Features

- GPT-powered movie concept and storyboard generation
- Character cast and image-prompt generation
- Six-scene storyboards with dialogue and video prompts
- GPT production assistant for scripts, shot lists, and creative planning
- Responsive interface designed to work on phones
- Server-side API routes; the OpenAI key is never sent to the browser

## Requirements

- Node.js 22 recommended
- An OpenAI API key with API billing/credits enabled

## Setup

1. Install dependencies: `npm install`
2. Create `.env.local` in the project root.
3. Add your server-side settings:

```env
OPENAI_API_KEY=your_secret_key_here
OPENAI_MODEL=gpt-6.2-sol
```

4. Start the development server: `npm run dev`
5. Open `http://localhost:3000`.

Never commit `.env.local`, paste a secret key into a browser component, or share it in screenshots. If a key is exposed, revoke it and create a replacement.

## Scripts

- `npm run dev` — local development
- `npm run lint` — ESLint checks
- `npm run build` — production build
- `npm start` — production server

## Deployment

Deploy the repository to a Next.js-compatible host such as Vercel. Add `OPENAI_API_KEY` and optionally `OPENAI_MODEL` to the host's server-side environment variables, then redeploy. GitHub Actions runs lint and production-build checks on pushes and pull requests.

## Media generation

This app generates text, story plans, character descriptions, and prompts. It does not itself render finished images, voice tracks, or videos. Those require a connected image, audio, or video generation provider and may have separate costs.
