# BRASSAY Self-Hosted AI Engine

## Product decision

BRASSAY will use self-hosted open-weight models and BRASSAY-owned orchestration. The production app must not silently call OpenAI, RunPod-hosted third-party APIs, or another paid generation API. A self-hosted GPU machine may still have electricity, hardware, hosting, and bandwidth costs; "no paid AI API" does not mean compute is free.

## Current verified state

- The Next.js website is deployed on Vercel.
- `app/api/generate/route.ts` is a deterministic story/scene template planner, not an LLM.
- `app/components/instant-movie-maker.tsx` records a locally drawn 2D canvas animatic as WebM. It is not generated cinematic footage.
- `app/components/production-studio.tsx` currently disables built-in voice and video generation and supports importing clips and combining them in-browser as WebM.
- No self-hosted model weights, inference server, or BRASSAY GPU worker were found in the inspected production files.

## Target architecture

1. **BRASSAY web app (Vercel):** customer UI, project metadata, job submission, progress polling, and signed download links. It must not run large video models inside Vercel serverless functions.
2. **BRASSAY inference worker (user-controlled GPU machine):** a separate service running on hardware controlled by BRASSAY. It loads approved model weights locally, accepts authenticated jobs, reports progress, and writes outputs to object storage.
3. **Model runtime:** start with one open-weight text-to-video model and its documented inference stack. Evaluate current licensing, commercial-use terms, VRAM needs, quality, and throughput before selecting and shipping weights. Do not assume "open source" automatically grants unrestricted commercial use.
4. **Storage:** private object storage for source assets and generated clips; short-lived signed URLs for downloads.
5. **Queue:** durable job queue with states `queued`, `running`, `succeeded`, and `failed`; retries must be idempotent.
6. **Audio:** add a locally hosted speech model only after video jobs are stable. Keep voice model licensing and voice-consent controls.
7. **Editor/export:** assemble generated clips and audio into a timeline; provide WebM first, then add MP4/H.264 via a server-side FFmpeg worker after testing.

## Delivery phases

### Phase 0 — foundation (this change)
- Record the architecture and constraints.
- Keep the existing production website unchanged.
- Do not claim AI video generation is available until an actual model worker has completed a test job.

### Phase 1 — worker prototype
- Select a commercially suitable open-weight video model after a license and hardware review.
- Provision a BRASSAY-controlled GPU host.
- Build a worker with health, submit-job, job-status, and result endpoints.
- Run a short prompt-to-video test and verify the resulting video file.

### Phase 2 — secure app integration
- Add server-only environment variables for worker URL and a long random service token.
- Add authenticated app routes that proxy job creation and status checks to the worker.
- Verify the signed-in user's project ownership before accepting a job.
- Never expose the worker token to browser JavaScript.

### Phase 3 — production workflow
- Add character reference images, reusable character IDs, scene sequencing, and job progress UI.
- Add private asset storage, quota/credit accounting, abuse limits, and failed-job refunds.
- Add local speech generation and audio mixing.

### Phase 4 — release
- Add server-side MP4 export, test long renders, test Android upload/download flows, and monitor worker health.
- Run end-to-end tests before enabling customer purchases for generation.

## Required configuration (not yet configured)

- `BRASSAY_ENGINE_URL`: private HTTPS base URL of the BRASSAY-controlled worker.
- `BRASSAY_ENGINE_TOKEN`: server-only random token used between the app and worker.
- Private storage credentials and queue credentials, selected during Phase 2.

Do not put secrets in GitHub source, client-side environment variables, screenshots, or chat messages. Do not add placeholder credentials. The app should report "engine offline/not configured" until a real worker passes its health check.

## Acceptance criteria

BRASSAY may label a feature "AI video generation" only after:
- the worker reports healthy and identifies its loaded model/version;
- a real generation job is accepted and reaches `succeeded`;
- the output is a playable video file, not a canvas animation or prompt;
- the output is stored privately and can be downloaded by its owning user;
- logs show no call to a paid third-party generation API.

## Implemented on the foundation branch

- Added `lib/brassay-auth.ts` to validate Supabase access tokens against the Supabase Auth user endpoint on the server.
- Updated `POST /api/generate` to reject missing or invalid sign-in tokens. This closes the previous gap where the browser sent a token but the route did not verify it.
- Added authenticated `GET /api/engine/status`. It reads `BRASSAY_ENGINE_URL` and `BRASSAY_ENGINE_TOKEN` only on the server, calls the worker's `GET /health` endpoint, and returns a sanitized online/offline result. The worker health response contract is JSON with `status: "ok"` (or `"healthy"`), and optional string fields `model` and `version`.
- The status route does not submit generation jobs, spend credits, or expose worker credentials. Job submission remains disabled until project ownership, durable queueing, quota/credit accounting, and private output storage are implemented.

These changes are on `self-hosted-engine-foundation` only. They are not production until reviewed, merged, and deployed.

## Follow-up hardening on the foundation branch

- Updated `/engine` so its story-planner request retrieves the current Supabase session and sends the access token required by the authenticated `/api/generate` route.
- Disabled the previous hosted Groq chat request. In independent mode, `/api/chat` now returns a clear not-installed response and makes no third-party AI request.
- The video and voice endpoints remain intentionally disabled until BRASSAY-controlled local inference workers exist. This prevents the interface from implying that real AI video or voice generation is available.

## Private worker scaffold added

- Added `engine-worker/` with a Dockerfile, pinned FastAPI/Uvicorn dependencies, bearer-token authentication, and a documented worker API contract.
- Added a health response that distinguishes a running service from a model that is actually ready to generate.
- The worker's job submission route intentionally returns HTTP 503 until a local model adapter and private output storage are installed. It does not create fake jobs or consume credits.
- Updated the app health check so a reachable worker is not labelled generation-ready unless it explicitly reports `generation_ready: true`.
- This scaffold still needs deployment on BRASSAY-controlled hardware, a commercially licensed model, durable job orchestration, private storage, and atomic customer credit accounting.

## Security hardening follow-up (2026-12-10)

- Added Supabase access-token verification to the video-generation and voice-generation POST routes, matching the existing story-planner authentication boundary.
- Unauthenticated requests now receive HTTP 401. Authenticated requests receive an explicit HTTP 503 until the corresponding BRASSAY-controlled local model is installed.
- The video response confirms that no job was queued and no credits were used. Neither route calls a hosted generation provider.
- These route changes are on `production-hardening-2026-12-10`; they have not been merged or deployed to production.
