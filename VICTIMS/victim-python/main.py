import os
import sys
import traceback
from fastapi import FastAPI, Response
from prometheus_client import generate_latest, CONTENT_TYPE_LATEST
from broken_module import get_api_key

app = FastAPI()

# Auto crash on startup if enabled
if os.environ.get("AUTO_CRASH") == "true":
    print("Simulating auto-crash on startup...")
    get_api_key()

@app.get("/health")
def health():
    return {"status": "up"}

@app.get("/crash")
def crash():
    try:
        return get_api_key()
    except Exception as e:
        print(f"Exception triggered in /crash:", file=sys.stderr)
        traceback.print_exc(file=sys.stderr)
        sys.stdout.flush()
        sys.stderr.flush()
        raise e

@app.get("/metrics")
def metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)
