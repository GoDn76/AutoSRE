import axios from 'axios';
import type { AiHealthResponse, RagSearchResult, MemoryStatsResponse, SimilarityInfluenceResponse } from '../types/api';

const aiApi = axios.create({
  baseURL: '/ai',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

export const getAiHealth = () =>
  aiApi.get<AiHealthResponse>('/health').then(r => r.data);

export const searchRagMemory = (query: string) =>
  aiApi.get<RagSearchResult>('/memory/search', { params: { query } }).then(r => r.data);

export const getMemoryStats = (serviceId?: string) =>
  aiApi.get<MemoryStatsResponse>('/memory/stats', { params: { service_id: serviceId } }).then(r => r.data);

export const querySimilarity = (payload: {
  service_id: string;
  anomaly_type: string;
  metrics_summary?: string;
  logs_summary?: string;
  stack_trace?: string;
  base_confidence?: number;
}) =>
  aiApi.post<SimilarityInfluenceResponse>('/memory/query-similarity', payload).then(r => r.data);

// ─── UPGRADED API CALLS ────────────────────────────────────────────────────────

import type {
  ChaosStatusResponse,
  BusinessMetricsResponse,
  PredictiveMemoryResponse,
  PredictiveCpuResponse,
  PredictiveScalingResponse,
  AnomalyStatusResponse,
  DiagnoseResponse
} from '../types/api';

// Chaos Engineering Panel
export const injectChaos = (type: string, serviceId: string) =>
  aiApi.post<{ status: string; type: string; service_id: string }>('/api/v1/chaos/inject', { type, service_id: serviceId }).then(r => r.data);

export const getChaosStatus = () =>
  aiApi.get<ChaosStatusResponse>('/api/v1/chaos/status').then(r => r.data);

export const resetChaos = () =>
  aiApi.post<{ status: string }>('/api/v1/chaos/reset').then(r => r.data);

// Business ROI Dashboard
export const getBusinessMetrics = () =>
  aiApi.get<BusinessMetricsResponse>('/api/v1/business/metrics').then(r => r.data);

// Predictive Intelligence
export const getPredictiveMemory = (serviceId: string) =>
  aiApi.get<PredictiveMemoryResponse>(`/api/v1/predict/memory/${serviceId}`).then(r => r.data);

export const getPredictiveCpu = (serviceId: string) =>
  aiApi.get<PredictiveCpuResponse>(`/api/v1/predict/cpu/${serviceId}`).then(r => r.data);

export const getPredictiveScaling = (serviceId: string, capacity = 100.0, horizonMins = 10.0) =>
  aiApi.get<PredictiveScalingResponse>(`/api/v1/predict/scaling/${serviceId}`, {
    params: { capacity, horizon_mins: horizonMins }
  }).then(r => r.data);

export const getAnomalyStatus = (serviceId: string) =>
  aiApi.get<AnomalyStatusResponse>(`/api/v1/anomaly/${serviceId}`).then(r => r.data);

// AI Diagnosis & Custom log diagnostics
export const runAiDiagnosis = (payload: {
  service_id: string;
  error_message: string;
  stack_trace: string;
  recent_logs: string[];
}) =>
  aiApi.post<DiagnoseResponse>('/api/v1/diagnose', payload).then(r => r.data);

