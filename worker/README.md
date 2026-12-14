# BRASSAY private GPU worker (deployment scaffold)

This folder prepares the worker service for a future computer owned and controlled by BRASSAY. It does **not** include trained image, video, or voice models and does not generate media yet. The inference endpoints intentionally return HTTP 503 until real model adapters and acceptance tests exist.

## Requirements

- A Linux machine (or Windows with WSL2) with a supported NVIDIA GPU and current NVIDIA driver.
- Docker Engine and the Docker Compose plugin.
- NVIDIA Container Toolkit configured for Docker.
- Rights-cleared model weights and licenses for every model you install.
- A secure HTTPS route from the Vercel app to this worker.

The Android phone is the control panel; it is not the GPU host for cinematic neural video generation. The worker software can be prepared now, but it cannot run neural inference until a compatible GPU machine and model weights are available.

## Configure the worker

1. Copy this folder to the GPU computer.
2. Copy `.env.example` to `.env`.
3. Set `BRASSAY_WORKER_TOKEN` to a long random secret (at least 32 random bytes).
4. Set `BRASSAY_WORKER_ID` to a unique worker name.
5. Keep model ID/path values empty until real, licensed weights have been installed.
6. Create a `models/` directory beside the compose file and place model files there. Do not commit model weights or `.env` to GitHub.

Example:

```bash
cd worker
cp .env.example .env
mkdir -p models
# Edit .env using a secure editor; never paste the token into chat.
docker compose up -d --build
docker compose logs -f
```

The service binds to `127.0.0.1:8787` only. This prevents direct public exposure. The container requests NVIDIA GPU access; it will not work unless the host NVIDIA driver and NVIDIA Container Toolkit are correctly installed.

## Connect to Vercel later

Do not enter placeholder values. Only after a real worker is running behind HTTPS, configure these server-only Vercel Production environment variables:

- `BRASSAY_GPU_WORKER_URL=https://your-secure-worker-host`
- `BRASSAY_GPU_WORKER_TOKEN=<the same secret as BRASSAY_WORKER_TOKEN>`

Never use a `NEXT_PUBLIC_*` variable for the worker token or any secret. Keep the worker behind an HTTPS reverse proxy, restrict inbound access, and use firewall rules. The Vercel owner-only health route sends the token server-side and never returns it to the browser.

## Health check

`GET /health` requires `Authorization: Bearer <token>`. It reports GPU detection and model files that exist at their configured paths. The response's `readyForInference` remains false because this scaffold has no inference adapters. A reachable worker is not proof of a functioning video model.

## Disabled generation routes

- `POST /v1/image/generate`
- `POST /v1/video/generate`
- `POST /v1/voice/generate`

These intentionally return HTTP 503 with `inference_adapter_not_implemented`. Do not change them to report success or return placeholder media. Enable a capability only after its real model adapter, license review, security checks, and capability-specific quality tests pass.

## Costs and limitations

Docker, FastAPI, and this worker scaffold are free/open-source software. GPU hardware, electricity, internet connectivity, storage, maintenance, and any optional rented compute are not free. No GPU machine is created or connected by this repository change.
