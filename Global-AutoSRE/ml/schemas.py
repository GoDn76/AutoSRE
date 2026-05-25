from pydantic import BaseModel, Field
from typing import List, Optional
import math

class MetricPoint(BaseModel):
    timestamp: float = Field(..., description="Unix timestamp of the metric")
    cpu_usage: float = Field(..., ge=0, le=100, description="CPU usage percentage")
    memory_usage: float = Field(..., ge=0, le=100, description="Memory usage percentage")
    latency_ms: float = Field(..., ge=0, description="Average response latency in milliseconds")
    error_rate: float = Field(..., ge=0, le=100, description="Error rate percentage")

class MetricsPayload(BaseModel):
    service_id: str = Field(..., description="Name of the target microservice")
    metrics_window: List[MetricPoint] = Field(..., min_length=10, description="Time-series data for analysis (min 10 points)")

class AnomalyResponse(BaseModel):
    service_id: str
    is_anomaly: bool
    anomaly_type: Optional[str] = None
    confidence_score: float
    time_to_failure_mins: Optional[float] = None
    recommended_action: Optional[str] = None
    details: str
    incident_id: Optional[str] = Field(None, description="ID for memory tracking")
    metrics_summary: Optional[str] = Field(None, description="Metrics summary for embedding")

class LogPayload(BaseModel):
    service_id: str = Field(..., description="Name of the failing microservice")
    error_message: str = Field(..., description="The primary exception or error message")
    stack_trace: Optional[str] = Field(None, description="The raw stack trace if available")
    recent_logs: List[str] = Field(default=[], description="Last 10-20 log lines leading up to the error")

class RCAResponse(BaseModel):
    service_id: str
    root_cause_summary: str = Field(..., description="Plain English explanation of what broke")
    suggested_action: str = Field(..., description="What the healing engine should do to fix it")
    confidence: str = Field(..., description="High, Medium, or Low")
    incident_id: Optional[str] = Field(None, description="ID for memory tracking")
    logs_summary: Optional[str] = Field(None, description="Logs summary for embedding")

class TrafficPoint(BaseModel):
    timestamp: float = Field(..., description="Unix timestamp")
    requests_per_second: float = Field(..., description="Traffic throughput at this exact moment")

class ScalingPayload(BaseModel):
    service_id: str
    traffic_window: List[TrafficPoint] = Field(..., min_length=5, description="Recent traffic history (min 5 points)")
    capacity_per_replica: float = Field(default=100.0, description="Max requests per second one pod can handle safely")
    forecast_horizon_mins: float = Field(default=10.0, description="How many minutes into the future to predict")

class ScalingResponse(BaseModel):
    service_id: str
    current_rps: float = Field(..., description="Current requests per second")
    predicted_rps: float = Field(..., description="Forecasted requests per second")
    suggested_replicas: int = Field(..., description="The absolute number of replicas the backend should scale to")

class IncidentPayload(BaseModel):
    error_log: str = Field(..., description="The core error message or stack trace snippet")

class StoreIncidentPayload(IncidentPayload):
    successful_action: str = Field(..., description="The action that fixed this issue (e.g., RESTART_POD)")

class MemoryResponse(BaseModel):
    match_found: bool
    confidence: float
    suggested_action: Optional[str] = None

class FeedbackPayload(BaseModel):
    incident_id: str = Field(..., description="ID of the incident being updated")
    decision_type: str = Field(..., description="Type of decision made (RESTART, SCALE, etc)")
    success: bool = Field(..., description="Whether the healing succeeded")
    resolution_time_seconds: float = Field(..., ge=0, description="Time taken to resolve in seconds")
    metrics_snapshot_after: Optional[dict] = Field(None, description="Metrics snapshot after healing")

class SimilarIncidentMetadata(BaseModel):
    id: Optional[str] = None
    service: str
    decisionType: str
    anomalyType: Optional[str] = None
    confidence: float
    success: bool
    resolution_time_seconds: float
    timestamp: str

class SimilarityInfluenceResponse(BaseModel):
    query_incident_id: Optional[str] = None
    similar_count: int
    similar_incidents: List[dict] = Field(..., description="Top similar incidents with metadata")
    adjusted_confidence: float
    decision_influence: str = Field(..., description="Decision distribution like 'SCALE 80%, RESTART 20%'")

class MemoryStatsResponse(BaseModel):
    total_incidents: int
    decision_stats: dict = Field(..., description="Stats per decision type")
