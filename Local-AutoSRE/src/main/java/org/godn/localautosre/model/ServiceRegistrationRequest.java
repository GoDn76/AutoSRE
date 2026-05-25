package org.godn.localautosre.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ServiceRegistrationRequest(
    @NotBlank(message = "serviceName must not be blank")
    @Size(min = 2, max = 50, message = "serviceName must be between 2 and 50 characters")
    String serviceName,

    @NotBlank(message = "baseUrl must not be blank")
    String baseUrl,

    @NotBlank(message = "healthUrl must not be blank")
    String healthUrl,

    @NotBlank(message = "metricsUrl must not be blank")
    String metricsUrl,

    @NotBlank(message = "logFilePath must not be blank")
    String logFilePath,

    @NotBlank(message = "dockerComposePath must not be blank")
    String dockerComposePath
) {}
