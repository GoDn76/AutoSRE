from fastapi import FastAPI, Query
from pydantic import BaseModel
from typing import Optional, Dict, Any
import uvicorn
from dotenv import load_dotenv

load_dotenv()

from ml.anomaly_detector import AnomalyDetector
from agents.graph import repair_graph
from agents.state import SREAgentState

app = FastAPI(title="Autonomous API Healing Platform - Intelligence Plane")
ml_detector = AnomalyDetector()

# ─── Request Model (matches Java IncidentPayload DTO exactly) ─────────────────
class IncidentPayload(BaseModel):
    incidentId: str
    serviceName: str
    language: str
    errorType: str
    stackTrace: str
    logs: str
    metrics: Optional[Dict[str, float]] = {}
    sourceCode: str
    filePath: str

# ─── Response Action Model ────────────────────────────────────────────────────
class ActionResponse(BaseModel):
    type: str
    filePath: Optional[str] = None
    patchedCode: Optional[str] = None

class HealingDecisionResponse(BaseModel):
    incidentId: str
    decisionType: str           # Enum: RESTART | SCALE | CODE_FIX | ROLLBACK | RATE_LIMIT | NO_ACTION
    confidence: float
    reasoning: str
    action: Optional[ActionResponse] = None

# ─── Endpoint 1: Main Analysis ────────────────────────────────────────────────
@app.post("/ai/analyze", response_model=HealingDecisionResponse)
async def analyze_incident(payload: IncidentPayload):
    print(f"\n[Brain] Received crash report for {payload.serviceName}")
    print(f"        Exception: {payload.errorType}")

    initial_state = {
        "payload": {
            "incidentId": payload.incidentId,
            "serviceName": payload.serviceName,
            "language": payload.language,
            "errorType": payload.errorType,
            "stackTrace": payload.stackTrace,
            "logs": payload.logs,
            "sourceCode": payload.sourceCode,
            "filePath": payload.filePath,
        },
        "messages": [],
        "diagnosis": "",
        "decision": "",
        "fix_code": "",
        "validation_errors": [],
        "iteration_count": 0,
        "pr_status": ""
    }

    print("[Brain] Starting LangGraph Repair Loop...")
    final_state = repair_graph.invoke(initial_state)
    print("\n[Brain] LangGraph Execution Complete.")

    raw_decision = final_state.get("decision", "NO_ACTION").upper()

    # Map legacy decisions to new enum values
    decision_map = {
        "CODE_FIX": "CODE_FIX",
        "INFRA_FIX": "RESTART",
        "INFRA_RESTART": "RESTART",
        "INFRA_SCALE_DB": "SCALE",
        "INFRA_FLUSH_CACHE": "ROLLBACK",
        "NO_ACTION": "NO_ACTION",
    }
    decision_type = decision_map.get(raw_decision, "RESTART")
    patched = final_state.get("fix_code", "")

    action = None
    if decision_type == "CODE_FIX" and patched:
        action = ActionResponse(type="PATCH_FILE", filePath=payload.filePath, patchedCode=patched)

    return HealingDecisionResponse(
        incidentId=payload.incidentId,
        decisionType=decision_type,
        confidence=0.88,
        reasoning=final_state.get("diagnosis", "AI determined a remediation action."),
        action=action
    )

# ─── Endpoint 2: AI Health Check ──────────────────────────────────────────────
@app.get("/ai/health")
async def ai_health():
    return {"status": "ok", "plane": "Intelligence Plane", "version": "1.0.0"}

# ─── Endpoint 3: RAG Memory Search ───────────────────────────────────────────
@app.get("/ai/memory/search")
async def memory_search(query: str = Query(..., description="Search query for past incidents")):
    try:
        from ml.rag_memory import RAGMemory
        rag = RAGMemory()
        similar = rag.query_similar_incident(query, query)
        if similar:
            results = [{
                "similarity": 0.9,
                "summary": query,
                "document": similar.get("past_incident", "") + "\n\n--- Fixed Code ---\n" + similar.get("past_fix", "")
            }]
        else:
            results = []
        return {"query": query, "results": results}
    except Exception as e:
        return {"query": query, "results": [], "error": str(e)}

# ─── Legacy metrics push endpoint (kept for backward compat) ──────────────────
@app.post("/api/heal/metrics")
async def receive_metrics(metrics: dict):
    service_id = metrics.get("serviceId", "unknown")
    mem = metrics.get("memory_mb")
    cpu = metrics.get("cpu_percent")
    if mem is not None:
        ml_detector.add_memory_data(service_id, mem)
        if ml_detector.detect_memory_leak(service_id):
            print(f"[ML-WARN] Memory Leak detected for {service_id}!")
    if cpu is not None:
        ml_detector.add_cpu_data(service_id, cpu)
        if ml_detector.detect_cpu_spike(service_id):
            print(f"[ML-WARN] CPU Spike detected for {service_id}!")
    return {"status": "analyzed"}

if __name__ == "__main__":
    print("Starting Python Intelligence Plane on port 8000...")
    uvicorn.run(app, host="0.0.0.0", port=8000)
