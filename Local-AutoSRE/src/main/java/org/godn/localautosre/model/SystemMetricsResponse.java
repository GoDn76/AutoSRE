package org.godn.localautosre.model;

public record SystemMetricsResponse(
    int totalServices,
    int activeIncidents,
    int totalHealed,
    int failedHeals,
    double avgCpu,
    double avgMemory
) {}
