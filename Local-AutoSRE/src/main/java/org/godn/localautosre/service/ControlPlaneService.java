package org.godn.localautosre.service;

import org.godn.localautosre.model.*;
import java.util.List;
import java.util.Map;

public interface ControlPlaneService {
    Map<String, Object> registerService(ServiceRegistrationRequest dto);
    Map<String, Object> deregisterService(String serviceId);
    Map<String, Object> precheckMetricsUrl(String metricsUrl);
    List<ServiceListResponse> getAllServices();
    ServiceListResponse getService(String serviceId);
    List<IncidentResponse> getIncidents(String serviceId, String status);
    IncidentDetailResponse getIncidentDetail(String incidentId);
    Map<String, Object> manualHeal(String serviceName);
    Map<String, Object> getHealStatus(String serviceId);
    SystemMetricsResponse getSystemMetrics();
    ServiceMetricsResponse getServiceMetrics(String serviceId);
    List<Map<String, Object>> getPrometheusTargets();
    List<AiDecisionAuditResponse> getAiDecisions();
    ExecutorStatusResponse getExecutorStatus();
    void updateExecutorPolicy(Map<String, Object> body);
}
