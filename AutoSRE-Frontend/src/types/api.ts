// ─── Java Control Plane DTOs ──────────────────────────────────────────────────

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
