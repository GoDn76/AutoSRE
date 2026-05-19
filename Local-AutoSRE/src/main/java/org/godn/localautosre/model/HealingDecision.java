package org.godn.localautosre.model;

public record HealingDecision(
    String incidentId,
    DecisionType decisionType,
    double confidence,
    String reasoning,
    Action action
) {
    public record Action(String type, String filePath, String patchedCode) {}
}
