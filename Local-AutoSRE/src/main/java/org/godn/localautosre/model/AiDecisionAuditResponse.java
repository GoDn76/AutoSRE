package org.godn.localautosre.model;

public record AiDecisionAuditResponse(
    String incidentId,
    DecisionType decisionType,
    double confidence,
    String reasoning
) {}
