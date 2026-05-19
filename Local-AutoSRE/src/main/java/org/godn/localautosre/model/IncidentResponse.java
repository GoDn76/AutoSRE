package org.godn.localautosre.model;

public record IncidentResponse(
    String incidentId,
    String serviceName,
    DecisionType decisionType,
    String status,
    double confidence,
    String createdAt
) {}
