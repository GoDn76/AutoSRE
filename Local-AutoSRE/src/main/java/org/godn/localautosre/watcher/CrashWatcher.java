package org.godn.localautosre.watcher;

import org.godn.localautosre.client.BrainClient;
import org.godn.localautosre.client.PrometheusClient;
import org.godn.localautosre.executor.HealingExecutor;
import org.godn.localautosre.model.HealingDecision;
import org.godn.localautosre.model.IncidentPayload;
import org.godn.localautosre.policy.PolicyEngine;
import org.godn.localautosre.registry.IncidentStore;
import org.godn.localautosre.registry.ServiceRegistry;
import org.godn.localautosre.verifier.GhostTrafficVerifier;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class CrashWatcher {

    private final ServiceRegistry serviceRegistry;
    private final BrainClient brainClient;
    private final PolicyEngine policyEngine;
    private final HealingExecutor healingExecutor;
    private final GhostTrafficVerifier ghostTrafficVerifier;
    private final PrometheusClient prometheusClient;
    private final IncidentStore incidentStore;

    // Track the last check time per container to avoid duplicate crash events
    private final Map<String, Instant> lastCheckTimes = new ConcurrentHashMap<>();

    public CrashWatcher(ServiceRegistry serviceRegistry, BrainClient brainClient,
                        PolicyEngine policyEngine, HealingExecutor healingExecutor,
                        GhostTrafficVerifier ghostTrafficVerifier, PrometheusClient prometheusClient,
                        IncidentStore incidentStore) {
        this.serviceRegistry = serviceRegistry;
        this.brainClient = brainClient;
        this.policyEngine = policyEngine;
        this.healingExecutor = healingExecutor;
        this.ghostTrafficVerifier = ghostTrafficVerifier;
        this.prometheusClient = prometheusClient;
        this.incidentStore = incidentStore;
    }

    @Scheduled(fixedDelay = 5000) // poll Docker logs every 5 seconds
    public void watchLogs() {
        Map<String, ServiceRegistry.PersistedService> services = serviceRegistry.getAllServices();

        for (Map.Entry<String, ServiceRegistry.PersistedService> entry : services.entrySet()) {
            String serviceId = entry.getKey();
            ServiceRegistry.PersistedService svc = entry.getValue();

            // Use the serviceName as the docker container name
            String containerName = svc.getServiceName();

            Instant now = Instant.now();
            Instant sinceTime = lastCheckTimes.getOrDefault(serviceId, now.minusSeconds(10));
            String sinceStr = sinceTime.toString();

            try {
                ProcessBuilder pb = new ProcessBuilder("docker", "logs", "--since", sinceStr, containerName);
                pb.redirectErrorStream(true);
                Process process = pb.start();

                boolean crashDetected = false;
                StringBuilder logBuffer = new StringBuilder();

                try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        logBuffer.append(line).append("\n");
                        if (line.contains("Exception") || line.contains("Error") || line.contains("Traceback")) {
                            crashDetected = true;
                        }
                    }
                }
                
                boolean finished = process.waitFor(10, java.util.concurrent.TimeUnit.SECONDS);
                if (!finished) {
                    System.err.println("[WATCHER] docker logs command timed out after 10s. Forcibly destroying logs process.");
                    process.destroyForcibly();
                    continue;
                }
                int exitCode = process.exitValue();

                if (exitCode == 0 && crashDetected) {
                    System.out.println("Crash detected in " + serviceId + " logs!");

                    // Check if there was a recent failed incident within a 2-minute cooldown window
                    boolean hasRecentFailure = incidentStore.getAll().stream()
                            .filter(i -> i.serviceName().equals(serviceId))
                            .findFirst()
                            .map(i -> {
                                if ("FAILED".equals(i.status())) {
                                    try {
                                        Instant timestamp = Instant.parse(i.timestamp());
                                        return java.time.Duration.between(timestamp, Instant.now()).toSeconds() < 120;
                                    } catch (Exception e) {
                                        return false;
                                    }
                                }
                                return false;
                            })
                            .orElse(false);

                    if (hasRecentFailure) {
                        System.out.println("[WATCHER] Service " + serviceId + " recently failed healing. Cooldown active, skipping automated heal trigger.");
                        lastCheckTimes.put(serviceId, now);
                        continue;
                    }

                    // Read source file if available (optional — for code patch payloads)
                    String sourceCode = "# Source unavailable";
                    String filePath = svc.getLogFilePath() != null ? svc.getLogFilePath() : "unknown";
                    try {
                        if (filePath != null && Files.exists(Paths.get(filePath))) {
                            sourceCode = Files.readString(Paths.get(filePath));
                        }
                    } catch (IOException e) {
                        System.err.println("[WATCHER] Could not read source file: " + e.getMessage());
                    }

                    // ─── Pull REAL metrics from Prometheus ───────────────────────────────────
                    String metricsUrl = svc.getMetricsUrl();
                    double cpuUsage    = prometheusClient.getCpuUsage(metricsUrl);
                    double memoryUsage = prometheusClient.getMemoryUsageMb(metricsUrl);
                    double requestRate = prometheusClient.getRequestRate(metricsUrl);

                    System.out.printf("[WATCHER] Real metrics for %s — CPU: %.2f%%, Mem: %.2fMB, RPS: %.2f%n",
                            serviceId, cpuUsage, memoryUsage, requestRate);

                    // Derive language from metricsUrl or service name heuristics
                    String language = "python";
                    if (svc.getServiceName().contains("node")) language = "javascript";

                    IncidentPayload payload = new IncidentPayload(
                            "INC-" + System.currentTimeMillis(),
                            serviceId,
                            language,
                            "LogBasedException",
                            logBuffer.toString(),     // stackTrace
                            logBuffer.toString(),     // logs
                            Map.of(
                                "cpuUsage",    cpuUsage,
                                "memoryUsage", memoryUsage,
                                "requestRate", requestRate
                            ),
                            sourceCode,
                            filePath
                    );

                    PolicyEngine.HealingMode currentMode = policyEngine.getMode();

                    if (currentMode == PolicyEngine.HealingMode.OBSERVABILITY_ONLY) {
                        System.out.println("[ORCHESTRATOR] Mode is OBSERVABILITY_ONLY. Logging incident and skipping heal.");
                    } else {
                        System.out.println("[ORCHESTRATOR] Asking Python Brain for RCA/Fix...");
                        HealingDecision decision = brainClient.sendIncidentPayload(payload);

                        if (decision != null) {
                            if (currentMode == PolicyEngine.HealingMode.MANUAL) {
                                System.out.println("[ORCHESTRATOR] MANUAL mode — AI Decision: " + decision.decisionType() + ". Awaiting human approval.");
                                // Save as pending
                                incidentStore.add(new IncidentStore.StoredIncident(
                                    payload.incidentId(), serviceId, payload.errorType(),
                                    logBuffer.toString(), logBuffer.toString(),
                                    cpuUsage, memoryUsage, requestRate,
                                    decision.decisionType(), decision.confidence(),
                                    decision.reasoning() != null ? decision.reasoning() : "",
                                    "PENDING_APPROVAL", java.time.Instant.now().toString()
                                ));
                                } else if (currentMode == PolicyEngine.HealingMode.AUTO) {
                                boolean approved = policyEngine.validateDecision(serviceId, decision);
                                if (approved) {
                                    long startAutoTime = System.currentTimeMillis();
                                    String composePath = svc.getDockerComposePath();
                                    healingExecutor.executeHealing(serviceId, filePath, composePath, decision);
                                    boolean healed = ghostTrafficVerifier.verifyService(serviceId);
                                    String finalStatus = healed ? "HEALED" : "FAILED";
                                    if (healed) {
                                        System.out.println("[ORCHESTRATOR] Incident " + payload.incidentId() + " successfully resolved autonomously.");
                                    } else {
                                        System.err.println("[ORCHESTRATOR] Incident " + payload.incidentId() + " failed ghost traffic verification. Escalating.");
                                    }
                                    // ── Save real incident to store ──────────────────────
                                    incidentStore.add(new IncidentStore.StoredIncident(
                                        payload.incidentId(), serviceId, payload.errorType(),
                                        logBuffer.toString(), logBuffer.toString(),
                                        cpuUsage, memoryUsage, requestRate,
                                        decision.decisionType(), decision.confidence(),
                                        decision.reasoning() != null ? decision.reasoning() : "",
                                        finalStatus, java.time.Instant.now().toString()
                                    ));

                                     double durationSeconds = (System.currentTimeMillis() - startAutoTime) / 1000.0;
                                     
                                     // Retrieve post-healing metrics asynchronously to feed the feedback system
                                     double postCpuUsage    = prometheusClient.getCpuUsage(svc.getMetricsUrl());
                                     double postMemoryUsage = prometheusClient.getMemoryUsageMb(svc.getMetricsUrl());
                                     double postRequestRate = prometheusClient.getRequestRate(svc.getMetricsUrl());
                                     
                                     java.util.Map<String, Object> metricsSnapshotAfter = java.util.Map.of(
                                         "cpuUsage", postCpuUsage,
                                         "memoryUsage", postMemoryUsage,
                                         "requestRate", postRequestRate
                                     );
                                     
                                     brainClient.sendHealingFeedback(
                                         payload.incidentId(), 
                                         decision.decisionType().name(), 
                                         healed, 
                                         durationSeconds,
                                         metricsSnapshotAfter
                                     );
                                }
                            }
                        }
                    }
                }

                lastCheckTimes.put(serviceId, now);

            } catch (IOException | InterruptedException e) {
                System.err.println("[WATCHER] Error reading docker logs for " + serviceId + ": " + e.getMessage());
                if (e instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                }
            }
        }
    }
}
