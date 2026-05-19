package org.godn.localautosre.model;

public record IncidentDetailResponse(
    String incidentId,
    String serviceName,
    String stackTrace,
    String logs,
    MetricsSnapshot metricsSnapshot,
    AiDecision aiDecision,
    ExecutionResult executionResult
) {
    public record MetricsSnapshot(double cpu, double memory, double errorRate) {}
    public record AiDecision(DecisionType decisionType, String reasoning, double confidence) {}
    public record ExecutionResult(boolean executed, String verification) {}
}
