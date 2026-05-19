package org.godn.localautosre.model;

public record ServiceRegistrationDTO(
    String serviceId,
    String logPath,
    String sourcePath,
    String composePath
) {}
