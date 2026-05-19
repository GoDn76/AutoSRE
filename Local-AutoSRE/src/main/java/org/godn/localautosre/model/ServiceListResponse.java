package org.godn.localautosre.model;

public record ServiceListResponse(
    String serviceName,
    String status,
    double cpuUsage,
    double memoryUsage,
    int replicas,
    String lastIncidentId,
    String healthUrl,
    String metricsUrl
) {}
