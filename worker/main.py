"""BRASSAY private GPU worker bootstrap.

This service is an authenticated adapter shell, not an image/video/voice model.
It reports a capability only when its model ID and weight path are configured
and the weight path exists. Generation endpoints intentionally fail closed
until a real inference adapter is implemented and tested for that model.
"""
from __future__ import annotations

import os
import secrets
import shutil
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import JSONResponse

app = FastAPI(title="BRASSAY Private GPU Worker", version="0.1.0")
CAPABILITIES = ("image", "video", "voice")


def configured_models() -> dict[str, dict[str, str]]:
    config = {
        "image": ("BRASSAY_IMAGE_MODEL_ID", "", "BRASSAY_IMAGE_MODEL_PATH"),
        "video": ("BRASSAY_VIDEO_MODEL_ID", "BRASSAY_VIDEO_MODEL_VERSION", "BRASSAY_VIDEO_MODEL_PATH"),
        "voice": ("BRASSAY_VOICE_MODEL_ID", "BRASSAY_VOICE_MODEL_VERSION", "BRASSAY_VOICE_MODEL_PATH"),
    }
    result: dict[str, dict[str, str]] = {}
    for capability, (id_key, version_key, path_key) in config.items():
        model_id, model_path = os.getenv(id_key, "").strip(), os.getenv(path_key, "").strip()
        version = os.getenv(version_key, "").strip() if version_key else ""
        if model_id and model_path and Path(model_path).is_file():
            result[capability] = {"modelId": model_id, "version": version or "unspecified"}
    return result


def gpu_available() -> bool:
    # NVIDIA driver utility is the minimal hardware signal; actual model runtime
    # must still perform its own CUDA/model self-test before production use.
    return shutil.which("nvidia-smi") is not None


def require_worker_token(authorization: str | None = Header(default=None)) -> None:
    expected = os.getenv("BRASSAY_WORKER_TOKEN", "").strip()
    supplied = authorization.removeprefix("Bearer ").strip() if authorization else ""
    if not expected or not supplied or not secrets.compare_digest(supplied, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


@app.get("/health")
def health(_: None = Depends(require_worker_token)) -> dict[str, Any]:
    models = configured_models()
    gpu = gpu_available()
    # Healthy means a real GPU and at least one mounted model are present.
    healthy = gpu and bool(models)
    return {
        "healthy": healthy,
        "workerId": os.getenv("BRASSAY_WORKER_ID", "brassay-worker")[:80],
        "capabilities": sorted(models.keys()),
        "modelVersions": {key: value["version"] for key, value in models.items()},
        "gpuDetected": gpu,
        "readyForInference": False,
        "message": "Worker bootstrap only: inference adapters and acceptance tests are still required.",
    }


@app.get("/")
def root() -> dict[str, str]:
    return {"service": "BRASSAY Private GPU Worker", "health": "/health"}


@app.post("/v1/{capability}/generate")
def generate(capability: str, _: None = Depends(require_worker_token)) -> JSONResponse:
    if capability not in CAPABILITIES:
        raise HTTPException(status_code=404, detail="Unknown capability")
    # Do not return fake media or mark jobs successful. A real model adapter
    # must replace this response only after model loading and validation.
    return JSONResponse(
        status_code=503,
        content={
            "ok": False,
            "status": "inference_adapter_not_implemented",
            "capability": capability,
            "message": "No BRASSAY model inference adapter is installed. No media was generated.",
        },
    )
