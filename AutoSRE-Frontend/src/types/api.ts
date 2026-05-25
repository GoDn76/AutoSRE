// ─── Java Control Plane DTOs ──────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface ServiceListResponse {
  serviceName: string;
  status: string;
  cpuUsage: number;
  memoryUsage: number;
  replicas: number;
  lastIncidentId: string;
  healthUrl: string;
  metricsUrl: string;
}

export interface ServiceRegistrationRequest {
  serviceName: string;
  baseUrl: string;
  healthUrl: string;
  metricsUrl: string;
  logFilePath: string;
  dockerComposePath: string;
}

export interface IncidentResponse {
  incidentId: string;
  serviceName: string;
  decisionType: DecisionType;
  status: string;
  confidence: number;
  timestamp: string;
}

export type DecisionType = 'CODE_FIX' | 'RESTART' | 'SCALE' | 'ROLLBACK' | 'RATE_LIMIT' | 'NO_ACTION';

export interface IncidentDetailResponse {
  incidentId: string;
  serviceName: string;
  stackTrace: string;
  logs: string;
  metricsSnapshot: MetricsSnapshot;
  aiDecision: AiDecision;
  executionResult: ExecutionResult;
}

export interface MetricsSnapshot {
  cpu: number;
  memory: number;
  errorRate: number;
}

export interface AiDecision {
  decisionType: DecisionType;
  reasoning: string;
  confidence: number;
}

export interface ExecutionResult {
  executed: boolean;
  verification: string;
}

export interface SystemMetricsResponse {
  totalServices: number;
  activeIncidents: number;
  totalHealed: number;
  failedHeals: number;
  avgCpu: number;
  avgMemory: number;
}

export interface ServiceMetricsResponse {
  cpuData: DataPoint[];
  memoryData: DataPoint[];
  requestRateData: DataPoint[];
}

export interface DataPoint {
  timestamp: number;
  value: number;
}

export interface AiDecisionAuditResponse {
  incidentId: string;
  decisionType: DecisionType;
  confidence: number;
  reasoning: string;
}

export interface ExecutorStatusResponse {
  mode: string;
  maxRestarts: number;
  maxScale: number;
  simulatedMode: boolean;
}

// ─── Python Intelligence Plane DTOs ───────────────────────────────────────────

export interface AiHealthResponse {
  status: string;
  plane: string;
  version: string;
}

export interface RagSearchResult {
  query: string;
  results: RagResult[];
  error?: string;
}

export interface RagResult {
  incidentId?: string;
  similarity?: number;
  summary?: string;
  document?: string;
  [key: string]: unknown;
}

export interface DecisionStats {
  total: number;
  successful: number;
  failed: number;
  avg_resolution_time: number;
  total_resolution_time: number;
  success_rate?: number;
}

export interface MemoryStatsResponse {
  total_incidents: number;
  decision_stats: Record<string, DecisionStats>;
}

export interface SimilarityInfluenceResponse {
  query_incident_id?: string | null;
  similar_count: number;
  similar_incidents: Array<Record<string, any>>;
  adjusted_confidence: number;
  decision_influence: string;
}

// ─── UPGRADED ML CORE INTEGRATION DTOs ──────────────────────────────────────────

export interface ChaosTimelineEvent {
  timestamp: string;
  event: string;
  description: string;
  type: string;
  status: 'active' | 'healing' | 'resolved' | 'system';
}

export interface ChaosStatusResponse {
  active_injections: string[];
  timeline: ChaosTimelineEvent[];
}

export interface BusinessRoiPoint {
  day: string;
  savings: number;
}

export interface BusinessMetricsResponse {
  mttr_reduction_pct: number;
  revenue_saved_dollars: number;
  downtime_prevented_hours: number;
  ai_healing_success_rate: number;
  autonomous_resolutions: number;
  mean_recovery_speed_secs: number;
  mean_manual_recovery_mins: number;
  infrastructure_savings_dollars: number;
  roi_trajectory: BusinessRoiPoint[];
}

export interface PredictiveMemoryResponse {
  service_id: string;
  metrics_analyzed: number;
  leak_detected: boolean;
  time_to_failure_mins: number | null;
  confidence_score: number;
  recommended_action: string;
  details: string;
  timestamp: string;
}

export interface PredictiveCpuResponse {
  service_id: string;
  metrics_analyzed: number;
  spike_detected: boolean;
  confidence_score: number;
  recommended_action: string;
  details: string;
  timestamp: string;
}

export interface PredictiveScalingResponse {
  service_id: string;
  current_replicas: number;
  recommended_replicas: number;
  traffic_forecast_rps: number;
  confidence_score: number;
  reasoning: string;
  timestamp: string;
}

export interface AnomalyStatusResponse {
  service_id: string;
  anomaly_detected: boolean;
  anomaly_type: string;
  confidence_score: number;
  severity_score: number;
  details: string;
  timestamp: string;
}

export interface DiagnoseResponse {
  service_id: string;
  root_cause: string;
  confidence: number;
  healing_action: string;
  details: string;
  timestamp: string;
}

