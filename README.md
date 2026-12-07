# BRASSAY AI MOVIE MAKER

## BRASSAY self-hosted video engine

The app includes a private ComfyUI connection layer for an open-weight video model (for example, a compatible Wan workflow). Users create scenes inside BRASSAY and choose anime or photorealistic styling; they do not need to open Kling.

### Required server configuration

Set these server-only environment variables in Vercel after a private GPU worker is provisioned:

- `BRASSAY_COMFYUI_URL`: base URL of the private ComfyUI server.
- `BRASSAY_COMFYUI_WORKFLOW`: ComfyUI API-format workflow JSON. Put the exact token `{{PROMPT}}` in the positive text-encoder prompt field. Optionally use `{{NEGATIVE_PROMPT}}` and `{{SEED}}` in the corresponding fields.
- `BRASSAY_COMFYUI_TOKEN`: optional bearer token if the GPU gateway requires it.

Never use a `NEXT_PUBLIC_` prefix for these values. Keep the GPU server behind an authenticated/private gateway; do not expose an unauthenticated ComfyUI port publicly.

### API

- `POST /api/video/generate` with `{ "prompt": "..." }` queues the workflow and returns a job ID.
- `GET /api/video/generate?jobId=...` checks job history and returns output file links.

### Important deployment facts

This code is the app-to-engine connection, not a running GPU server. A GPU host, compatible video model, and ComfyUI API workflow still need to be provisioned and tested. GPU rental and generation cost money; Vercel hosts the app/API bridge, not the video model itself.

Persistent project storage, multi-scene batch production, lip-sync, and final multi-clip MP4 assembly are future production steps.
