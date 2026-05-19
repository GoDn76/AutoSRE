import os
from fastapi import FastAPI, Response
from prometheus_client import generate_latest, CONTENT_TYPE_LATEST

app = FastAPI()

leaky_list = []

if os.environ.get("AUTO_CRASH") == "true":
    print("Simulating auto-crash on startup...")
    # Immediately trigger an Out of Memory error or crash
    leaky_list.append("X" * 10_000_000_000)

@app.get("/health")
def health():
    return {"status": "up"}

@app.get("/consume")
def consume():
    # Allocates ~10MB per request
    leaky_list.append("X" * 10_000_000)
    return {"status": "memory_allocated", "total_elements": len(leaky_list)}

@app.get("/metrics")
def metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)
