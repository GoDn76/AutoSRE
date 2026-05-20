import axios from 'axios';
import type {
  ServiceListResponse,
  ServiceRegistrationRequest,
  IncidentResponse,
  IncidentDetailResponse,
  SystemMetricsResponse,
  ServiceMetricsResponse,
  AiDecisionAuditResponse,
  ExecutorStatusResponse,
} from '../types/api';

const controlApi = axios.create({
  baseURL: '/api/control',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

// ─── Services ─────────────────────────────────────────────────────────────────

export const getServices = () =>
  controlApi.get<ServiceListResponse[]>('/services').then(r => r.data);

export const getService = (serviceId: string) =>
  controlApi.get<ServiceListResponse>(`/services/${serviceId}`).then(r => r.data);

export const registerService = (dto: ServiceRegistrationRequest) =>
  controlApi.post<{ status: string; serviceId: string }>('/services/register', dto).then(r => r.data);

export const deregisterService = (serviceId: string) =>
  controlApi.delete<{ status: string; serviceId: string }>(`/services/${serviceId}`).then(r => r.data);

// ─── Incidents ────────────────────────────────────────────────────────────────

export const getIncidents = (params?: { serviceId?: string; status?: string }) =>
  controlApi.get<IncidentResponse[]>('/incidents', { params }).then(r => r.data);

export const getIncidentDetail = (incidentId: string) =>
  controlApi.get<IncidentDetailResponse>(`/incidents/${incidentId}`).then(r => r.data);

// ─── Manual Heal ──────────────────────────────────────────────────────────────

export const triggerManualHeal = (serviceName: string) =>
  controlApi.post<{ status: string; incidentId: string; serviceName: string; message: string }>('/heal/manual', { serviceName }).then(r => r.data);

export const getHealStatus = (serviceId: string) =>
  controlApi.get<{ status: string; incidentId?: string; decisionType?: string; confidence?: number; reasoning?: string; reason?: string }>(`/heal/status/${serviceId}`).then(r => r.data);

// ─── Metrics ──────────────────────────────────────────────────────────────────

export const getSystemMetrics = () =>
  controlApi.get<SystemMetricsResponse>('/metrics/system').then(r => r.data);

export const getServiceMetrics = (serviceId: string) =>
  controlApi.get<ServiceMetricsResponse>(`/metrics/service/${serviceId}`).then(r => r.data);

// ─── AI Audit ─────────────────────────────────────────────────────────────────

export const getAiDecisions = () =>
  controlApi.get<AiDecisionAuditResponse[]>('/ai/decisions').then(r => r.data);

// ─── Executor ─────────────────────────────────────────────────────────────────

export const getExecutorStatus = () =>
  controlApi.get<ExecutorStatusResponse>('/executor/status').then(r => r.data);

export const precheckService = (metricsUrl: string) =>
  controlApi.get<{ status: 'UP' | 'DOWN' }>('/services/precheck', { params: { metricsUrl } }).then(r => r.data);

export const updatePolicy = (data: { mode: string; maxRestarts: number; maxScale: number; simulatedMode: boolean }) =>
  controlApi.post<{ status: 'SUCCESS' | 'FAILED' }>('/executor/policy', data).then(r => r.data);
