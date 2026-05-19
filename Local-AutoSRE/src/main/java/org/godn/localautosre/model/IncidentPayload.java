package org.godn.localautosre.model;

import java.util.Map;

/**
 * Incident payload representing a crash or exception event.
 * Decoupled payload to send the raw source code and details to Python Brain.
 */
public record IncidentPayload(
        String incidentId,
        String serviceName,
        String language,
        String errorType,
        String stackTrace,
        String logs,
        Map<String, Double> metrics,
        String sourceCode,
        String filePath
) {}
