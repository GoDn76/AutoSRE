import os
import json
import sys
import traceback
from fastapi import FastAPI, Response
from prometheus_client import generate_latest, CONTENT_TYPE_LATEST
import uvicorn

app = FastAPI()

def check_config():
    with open('config.json', 'r') as f:
        config = json.load(f)
    
    if config.get("db_host") != "production-db":
        raise Exception("Configuration Drift Detected: db_host is not production-db")

if os.environ.get("AUTO_CRASH") == "true":
    print("Simulating auto-crash on startup...")
    check_config()

@app.get("/health")
def health():
    return {"status": "up"}


@app.get("/metrics")
def metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)

@app.get("/crash")
def crash():
    try:
        check_config()
        return {"status": "success"}
    except Exception as e:
        print(f"Exception triggered in /crash:", file=sys.stderr)
        traceback.print_exc(file=sys.stderr)
        sys.stdout.flush()
        sys.stderr.flush()
        raise e

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8004)
