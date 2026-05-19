package org.godn.localautosre.model;

public record ExecutorStatusResponse(
    String mode,
    int maxRestarts,
    int maxScale,
    boolean simulatedMode
) {}
