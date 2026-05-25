package org.godn.localautosre.controller;

import org.godn.localautosre.dto.ApiResponse;
import org.godn.localautosre.model.*;
import org.godn.localautosre.service.ControlPlaneService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/control")
public class ControlPlaneController {

    private static final Logger log = LoggerFactory.getLogger(ControlPlaneController.class);

    private final ControlPlaneService controlPlaneService;

    public ControlPlaneController(ControlPlaneService controlPlaneService) {
        this.controlPlaneService = controlPlaneService;
    }

    // 1. SERVICE REGISTRATION
    @PostMapping("/services/register")
    public ResponseEntity<ApiResponse<Map<String, Object>>> registerService(@Valid @RequestBody ServiceRegistrationRequest dto) {
        log.info("[CONTROLLER] Incoming request: POST /services/register for serviceName={}", dto.serviceName());
        Map<String, Object> data = controlPlaneService.registerService(dto);
        return ResponseEntity.ok(ApiResponse.success(data, "Service enrolled successfully"));
    }

    @DeleteMapping("/services/{serviceId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> deregisterService(@PathVariable String serviceId) {
        log.info("[CONTROLLER] Incoming request: DELETE /services/{}", serviceId);
        Map<String, Object> data = controlPlaneService.deregisterService(serviceId);
        return ResponseEntity.ok(ApiResponse.success(data, "Service deregistered successfully"));
    }

    @GetMapping("/services/precheck")
    public ResponseEntity<ApiResponse<Map<String, Object>>> precheckMetricsUrl(@RequestParam String metricsUrl) {
        log.info("[CONTROLLER] Incoming request: GET /services/precheck?metricsUrl={}", metricsUrl);
        Map<String, Object> data = controlPlaneService.precheckMetricsUrl(metricsUrl);
        return ResponseEntity.ok(ApiResponse.success(data, "Pre-check verification succeeded"));
    }

    // 2. SERVICE LIST
    @GetMapping("/services")
    public ResponseEntity<ApiResponse<List<ServiceListResponse>>> getAllServices() {
        log.info("[CONTROLLER] Incoming request: GET /services");
        List<ServiceListResponse> data = controlPlaneService.getAllServices();
        return ResponseEntity.ok(ApiResponse.success(data, "Service list retrieved successfully"));
    }

    // 3. SERVICE DETAIL
    @GetMapping("/services/{serviceId}")
    public ResponseEntity<ApiResponse<ServiceListResponse>> getService(@PathVariable String serviceId) {
        log.info("[CONTROLLER] Incoming request: GET /services/{}", serviceId);
        ServiceListResponse data = controlPlaneService.getService(serviceId);
        return ResponseEntity.ok(ApiResponse.success(data, "Service details retrieved successfully"));
    }

    // 4. INCIDENT LIST
    @GetMapping("/incidents")
    public ResponseEntity<ApiResponse<List<IncidentResponse>>> getIncidents(
            @RequestParam(required = false) String serviceId,
            @RequestParam(required = false) String status) {
        log.info("[CONTROLLER] Incoming request: GET /incidents with serviceId={}, status={}", serviceId, status);
        List<IncidentResponse> data = controlPlaneService.getIncidents(serviceId, status);
        return ResponseEntity.ok(ApiResponse.success(data, "Incidents list retrieved successfully"));
    }

    // 5. INCIDENT DETAIL
    @GetMapping("/incidents/{incidentId}")
    public ResponseEntity<ApiResponse<IncidentDetailResponse>> getIncidentDetail(@PathVariable String incidentId) {
        log.info("[CONTROLLER] Incoming request: GET /incidents/{}", incidentId);
        IncidentDetailResponse data = controlPlaneService.getIncidentDetail(incidentId);
        return ResponseEntity.ok(ApiResponse.success(data, "Incident details retrieved successfully"));
    }

    // 6. MANUAL HEAL TRIGGER
    @PostMapping("/heal/manual")
    public ResponseEntity<ApiResponse<Map<String, Object>>> manualHeal(@RequestBody Map<String, String> request) {
        String serviceName = request.get("serviceName");
        if (serviceName == null || serviceName.isBlank()) {
            throw new IllegalArgumentException("serviceName is required");
        }
        log.info("[CONTROLLER] Incoming request: POST /heal/manual with serviceName={}", serviceName);
        Map<String, Object> data = controlPlaneService.manualHeal(serviceName);
        return ResponseEntity.ok(ApiResponse.success(data, "Manual healing pipeline triggered"));
    }

    // 6b. HEAL STATUS POLL
    @GetMapping("/heal/status/{serviceId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getHealStatus(@PathVariable String serviceId) {
        log.info("[CONTROLLER] Incoming request: GET /heal/status/{}", serviceId);
        Map<String, Object> data = controlPlaneService.getHealStatus(serviceId);
        return ResponseEntity.ok(ApiResponse.success(data, "Heal status retrieved successfully"));
    }

    // 7. SYSTEM METRICS
    @GetMapping("/metrics/system")
    public ResponseEntity<ApiResponse<SystemMetricsResponse>> getSystemMetrics() {
        log.info("[CONTROLLER] Incoming request: GET /metrics/system");
        SystemMetricsResponse data = controlPlaneService.getSystemMetrics();
        return ResponseEntity.ok(ApiResponse.success(data, "Host system metrics retrieved successfully"));
    }

    @GetMapping("/metrics/service/{serviceId}")
    public ResponseEntity<ApiResponse<ServiceMetricsResponse>> getServiceMetrics(@PathVariable String serviceId) {
        log.info("[CONTROLLER] Incoming request: GET /metrics/service/{}", serviceId);
        ServiceMetricsResponse data = controlPlaneService.getServiceMetrics(serviceId);
        return ResponseEntity.ok(ApiResponse.success(data, "Service metrics retrieved successfully"));
    }

    // 7b. PROMETHEUS HTTP SD TARGETS
    @GetMapping("/prometheus/targets")
    public ResponseEntity<List<Map<String, Object>>> getPrometheusTargets() {
        log.info("[CONTROLLER] Incoming request: GET /prometheus/targets");
        List<Map<String, Object>> data = controlPlaneService.getPrometheusTargets();
        return ResponseEntity.ok(data);
    }

    // 8. AI DECISION AUDIT
    @GetMapping("/ai/decisions")
    public ResponseEntity<ApiResponse<List<AiDecisionAuditResponse>>> getAiDecisions() {
        log.info("[CONTROLLER] Incoming request: GET /ai/decisions");
        List<AiDecisionAuditResponse> data = controlPlaneService.getAiDecisions();
        return ResponseEntity.ok(ApiResponse.success(data, "AI decisions audit logs retrieved successfully"));
    }

    // 9. EXECUTOR STATUS
    @GetMapping("/executor/status")
    public ResponseEntity<ApiResponse<ExecutorStatusResponse>> getExecutorStatus() {
        log.info("[CONTROLLER] Incoming request: GET /executor/status");
        ExecutorStatusResponse data = controlPlaneService.getExecutorStatus();
        return ResponseEntity.ok(ApiResponse.success(data, "Executor status retrieved successfully"));
    }

    @PostMapping("/executor/policy")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateExecutorPolicy(@RequestBody Map<String, Object> body) {
        log.info("[CONTROLLER] Incoming request: POST /executor/policy");
        controlPlaneService.updateExecutorPolicy(body);
        return ResponseEntity.ok(ApiResponse.success(Map.of("status", "SUCCESS"), "Executor policy updated successfully"));
    }
}
