package org.godn.localautosre.model;

public record ServiceRegistrationRequest(
    String serviceName,
    String baseUrl,
    String healthUrl,
    String metricsUrl,
    String logFilePath,
    String dockerComposePath
) {}
