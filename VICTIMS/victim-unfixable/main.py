import os
import sys
import traceback
from fastapi import FastAPI, Response, HTTPException
from prometheus_client import generate_latest, CONTENT_TYPE_LATEST

app = FastAPI()

@app.get("/health")
def health():
    if os.path.exists("health_failed_flag"):
        raise HTTPException(status_code=500, detail="Service unhealthy - database integrity constraint violated")
    return {"status": "up"}

@app.get("/crash")
def crash():
    print("Crash endpoint triggered! Writing health_failed_flag and throwing database error...", file=sys.stderr)
    # Write the health failed flag to disk
    with open("health_failed_flag", "w") as f:
        f.write("failed")
    sys.stdout.flush()
    sys.stderr.flush()
    # Raise exception to write trace to docker logs
    raise RuntimeError("Database integrity violation: Foreign key constraint fails on table 'orders'.")

@app.get("/metrics")
def metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)
