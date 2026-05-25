import axios from 'axios';
import type {
  ApiResponse,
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
  controlApi.get<ApiResponse<ServiceListResponse[]>>('/services').then(r => r.data.data);

export const getService = (serviceId: string) =>
  controlApi.get<ApiResponse<ServiceListResponse>>(`/services/${serviceId}`).then(r => r.data.data);

export const registerService = (dto: ServiceRegistrationRequest) =>
  controlApi.post<ApiResponse<{ status: string; serviceId: string }>>('/services/register', dto).then(r => r.data.data);

export const deregisterService = (serviceId: string) =>
  controlApi.delete<ApiResponse<{ status: string; serviceId: string }>>(`/services/${serviceId}`).then(r => r.data.data);

// ─── Incidents ────────────────────────────────────────────────────────────────

export const getIncidents = (params?: { serviceId?: string; status?: string }) =>
  controlApi.get<ApiResponse<IncidentResponse[]>>('/incidents', { params }).then(r => r.data.data);

export const getIncidentDetail = (incidentId: string) =>
  controlApi.get<ApiResponse<IncidentDetailResponse>>(`/incidents/${incidentId}`).then(r => r.data.data);

// ─── Manual Heal ──────────────────────────────────────────────────────────────

export const triggerManualHeal = (serviceName: string) =>
  controlApi.post<ApiResponse<{ status: string; incidentId: string; serviceName: string; message: string }>>('/heal/manual', { serviceName }).then(r => r.data.data);

export const getHealStatus = (serviceId: string) =>
  controlApi.get<ApiResponse<{ status: string; incidentId?: string; decisionType?: string; confidence?: number; reasoning?: string; reason?: string }>>(`/heal/status/${serviceId}`).then(r => r.data.data);

// ─── Metrics ──────────────────────────────────────────────────────────────────

export const getSystemMetrics = () =>
  controlApi.get<ApiResponse<SystemMetricsResponse>>('/metrics/system').then(r => r.data.data);

export const getServiceMetrics = (serviceId: string) =>
  controlApi.get<ApiResponse<ServiceMetricsResponse>>(`/metrics/service/${serviceId}`).then(r => r.data.data);

// ─── AI Audit ─────────────────────────────────────────────────────────────────

export const getAiDecisions = () =>
  controlApi.get<ApiResponse<AiDecisionAuditResponse[]>>('/ai/decisions').then(r => r.data.data);

// ─── Executor ─────────────────────────────────────────────────────────────────

export const getExecutorStatus = () =>
  controlApi.get<ApiResponse<ExecutorStatusResponse>>('/executor/status').then(r => r.data.data);

export const precheckService = (metricsUrl: string) =>
  controlApi.get<ApiResponse<{ status: 'UP' | 'DOWN' }>>('/services/precheck', { params: { metricsUrl } }).then(r => r.data.data);

export const updatePolicy = (data: { mode: string; maxRestarts: number; maxScale: number; simulatedMode: boolean }) =>
  controlApi.post<ApiResponse<{ status: 'SUCCESS' | 'FAILED' }>>('/executor/policy', data).then(r => r.data.data);
