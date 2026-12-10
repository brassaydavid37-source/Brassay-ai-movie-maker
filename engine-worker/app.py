import os
import sqlite3
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="BRASSAY Private Engine Worker", version="0.1.0")
DB_PATH = os.getenv("BRASSAY_JOB_DB", "/data/jobs.sqlite3")
TOKEN = os.getenv("BRASSAY_ENGINE_TOKEN", "")
MODEL_ID = os.getenv("BRASSAY_VIDEO_MODEL_ID", "").strip()


def authorize(authorization: Optional[str]):
    if not TOKEN:
        raise HTTPException(status_code=503, detail="Worker service token is not configured")
    if authorization != f"Bearer {TOKEN}":
        raise HTTPException(status_code=401, detail="Unauthorized")


class JobRequest(BaseModel):
    owner_id: str = Field(min_length=1, max_length=128)
    project_id: str = Field(min_length=1, max_length=128)
    prompt: str = Field(min_length=10, max_length=12000)


@app.get("/health")
def health(authorization: Optional[str] = Header(default=None)):
    authorize(authorization)
    return {"status": "healthy", "service": "brassay-private-worker", "version": "0.1.0", "model": MODEL_ID or None, "generation_ready": False, "message": "Worker foundation is running; local video model adapter is not installed."}


@app.post("/v1/jobs", status_code=503)
def submit_job(payload: JobRequest, authorization: Optional[str] = Header(default=None)):
    authorize(authorization)
    raise HTTPException(status_code=503, detail="BRASSAY video model is not installed. No generation job was queued and no credits were used.")


@app.get("/v1/jobs/{job_id}")
def get_job(job_id: str, owner_id: str, authorization: Optional[str] = Header(default=None)):
    authorize(authorization)
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)
    with sqlite3.connect(DB_PATH, timeout=15) as conn:
        conn.row_factory = sqlite3.Row
        conn.execute("CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, project_id TEXT NOT NULL, prompt TEXT NOT NULL, status TEXT NOT NULL, error TEXT, output_uri TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)")
        row = conn.execute("SELECT id, project_id, status, error, output_uri, created_at, updated_at FROM jobs WHERE id=? AND owner_id=?", (job_id, owner_id)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return dict(row)
