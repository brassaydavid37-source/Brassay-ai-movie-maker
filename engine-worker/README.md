# BRASSAY Private Engine Worker

This is the BRASSAY-controlled worker service foundation. It is separate from the Next.js app and is designed to run on a BRASSAY-owned GPU computer/server.

## Current capability

- Bearer-token protected health endpoint.
- Versioned worker identity and explicit `generation_ready` signal.
- Authenticated job endpoint that fails closed until a real local video model adapter and private output storage are installed.
- Job lookup is scoped to an owner ID.
- No OpenAI, Groq, RunPod, or other hosted generation API is called.

**Important:** this is a service scaffold, not a functioning video generator. `/v1/jobs` intentionally returns HTTP 503. It does not queue work, consume credits, or create fake video files.

## Run locally

Requires Python 3.12 and Docker (or a Python virtual environment).

```sh
cd engine-worker
export BRASSAY_ENGINE_TOKEN='use-a-long-random-secret'
docker build -t brassay-worker .
docker run --rm -p 8080:8080 -e BRASSAY_ENGINE_TOKEN="$BRASSAY_ENGINE_TOKEN" -v brassay-worker-data:/data brassay-worker
```

Use HTTPS when exposed outside a trusted private network. Keep the token server-side; set the same value as `BRASSAY_ENGINE_TOKEN` in Vercel. Set `BRASSAY_ENGINE_URL` to the worker's HTTPS base URL.

## Health contract

`GET /health` requires `Authorization: Bearer <token>` and returns `status`, `service`, `version`, `model`, and `generation_ready`. The app must only show the engine as ready when `generation_ready` is `true`.

## Before enabling real generation

1. Select a model only after reviewing its commercial license and hardware requirements.
2. Implement and test the local inference adapter; load model weights on the BRASSAY-controlled GPU.
3. Add durable job submission, progress updates, cancellation, retries, and idempotency.
4. Add private object storage and short-lived signed downloads.
5. Add authenticated app-side project ownership checks and atomic credit reservation/refund logic.
6. Run an end-to-end prompt-to-video test and verify the output is playable before enabling customer generation.

Do not expose this worker directly to browsers. Only the authenticated Next.js server should call it.