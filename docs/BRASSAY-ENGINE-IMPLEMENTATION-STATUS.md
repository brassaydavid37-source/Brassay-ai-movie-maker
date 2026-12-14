# BRASSAY private engine implementation status

This commit adds the software contracts and fail-closed readiness gates for the four unfinished engine layers. It does **not** contain trained neural weights or GPU compute.

| Layer | Software foundation | Operational generation |
|---|---|---|
| Private image engine | Request schema, validation, readiness gate | Not configured |
| Private neural video engine | Job schema, validation, readiness gate | Not configured |
| Private neural voice engine | Dialogue schema, validation, readiness gate | Not configured |
| Private GPU worker | Worker contract, HTTPS validation, readiness gate | Not connected |

## Runtime configuration names

- Image: `BRASSAY_IMAGE_WORKER_URL`, `BRASSAY_IMAGE_MODEL_ID`
- Video: `BRASSAY_VIDEO_WORKER_URL`, `BRASSAY_VIDEO_MODEL_ID`, `BRASSAY_VIDEO_MODEL_VERSION`
- Voice: `BRASSAY_VOICE_WORKER_URL`, `BRASSAY_VOICE_MODEL_ID`, `BRASSAY_VOICE_MODEL_VERSION`
- GPU worker: `BRASSAY_GPU_WORKER_URL`, `BRASSAY_GPU_WORKER_TOKEN`

These are configuration contracts only. Adding environment variables does not create model weights, train a model, or provision a GPU. Never place worker tokens in client-side `NEXT_PUBLIC_*` variables. The worker token must remain server-side.

## Completion gates

1. Obtain or train models using data with documented rights, licenses, and consent.
2. Deploy a private GPU worker with authenticated health checks, queue limits, storage controls, and observability.
3. Mount/version the model weights and connect the image, video, and voice runtimes.
4. Pass identity consistency, temporal coherence, prompt adherence, audio intelligibility, consent, and export tests.
5. Enable each capability only after its own acceptance tests pass.

Until then, BRASSAY must report neural generation as unavailable. The current shot planner, character bible, local animatic renderer, and device-voice preview remain separate capabilities.


## Private worker health protocol

The owner-only endpoint `GET /api/engine/worker-health` verifies the Supabase bearer session against `BRASSAY_OWNER_EMAIL`, then probes `GET {BRASSAY_GPU_WORKER_URL}/health` over HTTPS using the server-only `BRASSAY_GPU_WORKER_TOKEN`. The token is never returned to the browser. The worker should return JSON with `healthy: true`, `workerId`, `capabilities` (image/video/voice), and `modelVersions`. The route fails closed and times out if the worker cannot be reached. Configure both worker environment variables only after an actual worker has been provisioned; do not use placeholder URLs or tokens.


## Future owned GPU computer package

A starter service is now in `worker/`. It includes bearer-token protection, a health endpoint, hardware/model-file detection, setup instructions, and intentionally disabled inference routes. It is a deployment scaffold only: it contains no neural weights and does not generate image, video, or voice output. The health signal is not a model-quality certification. Follow `worker/README.md` when BRASSAY has a suitable owned GPU computer. Keep the worker disconnected until the machine, models, HTTPS endpoint, and acceptance tests are real.
