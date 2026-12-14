# BRASSAY private GPU worker (bootstrap)

This folder prepares the worker service for a future computer owned and controlled by BRASSAY. It does **not** include trained image, video, or voice models and does not generate media yet.

## Requirements

- A Linux or Windows machine running Linux/WSL2 with a supported NVIDIA GPU and current NVIDIA driver.
- Python 3.11 or newer.
- Rights-cleared model weights and licenses for every model you install.
- A secure HTTPS route from the Vercel app to this worker. Do not expose the worker directly to the public internet without a TLS reverse proxy and firewall.

The Android phone is the control panel; it is not the GPU host for cinematic neural video generation.

## Install on the future GPU computer

```bash
cd worker
python -m venv .venv
# Linux/macOS:
source .venv/bin/activate
# Windows PowerShell:
# .venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` and set a long random `BRASSAY_WORKER_TOKEN`. Keep this file private. Add each model ID and absolute weight-file path only after the model has been legally obtained and installed. Never commit `.env` or model weights to GitHub.

Start the service (development/local network only):

```bash
# Load variables from .env using your preferred secret manager or shell.
uvicorn main:app --host 127.0.0.1 --port 8787
```

For remote production access, put it behind HTTPS (for example, a reverse proxy on a secured host), restrict inbound traffic, use a firewall, and configure Vercel with the HTTPS base URL and the same token as server-only environment variables:

- `BRASSAY_GPU_WORKER_URL=https://your-secure-worker-host`
- `BRASSAY_GPU_WORKER_TOKEN=<same secret as BRASSAY_WORKER_TOKEN>`

Do not add placeholder values to Vercel. Do not use `NEXT_PUBLIC_` for secrets.

## Health check

`GET /health` requires `Authorization: Bearer <token>`. It reports model IDs/versions only when their weight files exist and reports whether `nvidia-smi` is available. The health endpoint is a basic hardware/configuration signal, not proof of model quality or production readiness.

## Important safety gate

`POST /v1/image/generate`, `/v1/video/generate`, and `/v1/voice/generate` intentionally return HTTP 503. They must remain disabled until a real model adapter is implemented, model licenses and data provenance are documented, and capability-specific quality/security tests pass. Never change these endpoints to return placeholder media or fake success.
