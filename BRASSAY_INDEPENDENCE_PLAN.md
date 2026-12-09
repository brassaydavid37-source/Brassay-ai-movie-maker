# BRASSAY AI MOVIE MAKER — Independence Plan

## Product direction

BRASSAY AI MOVIE MAKER is intended to become a studio-controlled movie-production platform. The long-term goal is to avoid dependence on paid third-party AI generation APIs such as hosted text, image, video, and voice providers.

**Important:** Independence does not mean computing is free. AI inference and video rendering require hardware, electricity, storage, and maintenance. The project should use free/open-source software and available local hardware first, then move inference onto BRASSAY-controlled hardware as resources become available.

## Non-negotiable principles

1. No paid third-party generation API is required for the core workflow.
2. Keep model execution behind BRASSAY-owned internal interfaces so models can be replaced without rewriting the app.
3. Keep customer data, project files, prompts, and generated assets under BRASSAY-controlled storage and access rules.
4. Never expose model or storage secrets in browser code.
5. Do not advertise a feature as offline, free, self-hosted, or independent until it has been tested in that mode.
6. Preserve a usable manual workflow when local AI hardware is unavailable.

## Current dependency audit (repository review, 2026-12-09)

- Movie story and character text generation calls the hosted Groq API and requires `GROQ_API_KEY`.
- Video generation is wired to a WAN 2.6 RunPod endpoint.
- Voice generation is handled by a separate server route and must be audited before it can be called independent.
- The production workspace can combine user-supplied video clips in the browser, but currently exports WebM rather than MP4.
- Supabase is used for owner authentication. Vercel hosts the web application.

Therefore, the current production app is **not yet self-dependent**. This document records the target architecture; it does not claim that external generation dependencies have already been removed.

## Build sequence

### Phase 1 — Secure BRASSAY-owned interfaces
- Define internal interfaces for text, image, video, audio, storage, and rendering.
- Route every generation request through BRASSAY server-side code.
- Add provider/model capability flags and explicit fallback behavior.
- Remove paid-provider assumptions from user-facing copy unless that provider is actually selected.

### Phase 2 — Free local-first production tools
- Build screenplay, shot-list, storyboard, continuity, asset-library, and production-planning tools that work without an AI API.
- Support importing images, audio, and video made with any tool.
- Keep editing and project organization usable even when no model is available.

### Phase 3 — BRASSAY-controlled open models
- Evaluate open-weight text, image, video, and audio models for their licenses and hardware requirements.
- Package reproducible model runners and inference workers that BRASSAY can operate.
- Start with tasks that fit available hardware; do not promise full-length cinematic video generation on a phone.

### Phase 4 — Studio-owned rendering and storage
- Operate inference workers on BRASSAY-controlled computers/servers when hardware and electricity are available.
- Add job queues, progress reporting, storage quotas, backups, and failure recovery.
- Keep generated files and project metadata under studio control.

### Phase 5 — Production-grade export
- Add reliable timeline editing, audio mixing, subtitles, and MP4 export.
- Test long projects, mobile-browser memory limits, and interrupted uploads.
- Add automated build and end-to-end tests before calling the platform production-ready.

## Acceptance criteria for “self-dependent”

The platform may only be described as self-dependent when:
- Core story, character, image, video, and audio generation run on BRASSAY-controlled infrastructure or on-device models, with no paid external inference API.
- Core project storage and rendering are controlled by BRASSAY.
- A documented test proves the workflow works with external generation API credentials removed.
- Any remaining hosting, authentication, domain, hardware, electricity, and bandwidth costs are disclosed.

## Immediate next engineering task

Audit the voice route, video route, storage, and authentication dependencies. Then implement the local-first screenplay/storyboard workflow before attempting to host large video-generation models. This delivers useful production capability without pretending that high-end video inference is free.
