# BRASSAY AI MOVIE MAKER — Independent Engine Foundation

## What this commit establishes

- A BRASSAY-owned TypeScript contract for text, image, video, and audio jobs.
- A server-only health check for a BRASSAY-operated worker.
- A public status endpoint at `/api/engine/status` that never exposes secrets.
- No automatic fallback to Groq, OpenAI, RunPod, or another hosted generation API.

## Current truthful capability state

The built-in story planner and browser animatic can work without a paid generation API. Photorealistic video, image generation, and local voice synthesis are not supplied by this foundation. They require compatible open-weight models, model licenses, storage, and compute hardware.

## Connecting BRASSAY-owned hardware later

Configure these server-side Vercel environment variables only when a BRASSAY-controlled worker exists:

- `BRASSAY_ENGINE_URL`: private or authenticated HTTPS base URL for the worker.
- `BRASSAY_ENGINE_TOKEN`: optional worker access token.

The worker must expose `GET /health` and return JSON similar to:

```json
{
  "name": "BRASSAY Local Worker",
  "version": "0.1.0",
  "capabilities": {
    "text": true,
    "image": false,
    "video": false,
    "audio": false
  }
}
```

Do not set these variables to a paid provider URL. Do not put the token in browser code.

## Next implementation stages

1. Build a reproducible worker package with a documented open-model license and hardware requirements.
2. Add authenticated job submission, progress polling, cancellation, and bounded queues.
3. Start with a small text/image model that fits BRASSAY's available hardware.
4. Add video and audio workers only after hardware and model-license checks.
5. Add studio-controlled asset storage, retention, quotas, and backups.
6. Test the complete workflow with third-party generation credentials absent.

## Cost and device limits

Open-source software and model weights may have no license fee, but inference still consumes hardware, electricity, storage, and bandwidth. An Android phone can control jobs and perform lightweight editing; it should not be advertised as capable of generating long photorealistic movies locally unless that is demonstrated on the target device.
