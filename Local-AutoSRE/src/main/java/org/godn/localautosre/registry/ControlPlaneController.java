package org.godn.localautosre.registry;

import org.godn.localautosre.client.BrainClient;
import org.godn.localautosre.client.PrometheusClient;
import org.godn.localautosre.executor.HealingExecutor;
import org.godn.localautosre.model.*;
import org.godn.localautosre.policy.PolicyEngine;
import org.godn.localautosre.verifier.GhostTrafficVerifier;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/control")
public class ControlPlaneController {

    private final ServiceRegistry serviceRegistry;
    private final PolicyEngine policyEngine;
    private final PrometheusClient prometheusClient;
    private final BrainClient brainClient;
    private final HealingExecutor healingExecutor;
    private final GhostTrafficVerifier ghostTrafficVerifier;
    private final IncidentStore incidentStore;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(1))
            .build();

    // In-memory heal status tracker for polling
    private final Map<String, Map<String, Object>> healStatusMap = new ConcurrentHashMap<>();

    private volatile double cachedSystemCpuPercent = 0.0;

    @Scheduled(fixedRate = 5000)
    public void updateSystemCpuPercent() {
        try {
            com.sun.management.OperatingSystemMXBean osBean = 
                (com.sun.management.OperatingSystemMXBean) java.lang.management.ManagementFactory.getOperatingSystemMXBean();
            double cpuLoad = osBean.getCpuLoad();
            if (cpuLoad >= 0.0) {
                cachedSystemCpuPercent = Math.round(cpuLoad * 100.0 * 100.0) / 100.0;
                return;
            }
        } catch (Exception e) {
            // Ignore
        }

        // Fallback execution
        try {
            String os = System.getProperty("os.name").toLowerCase();
            if (os.contains("win")) {
                ProcessBuilder pb = new ProcessBuilder("powershell.exe", "-Command", 
                    "Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average | Select-Object -ExpandProperty Average");
                pb.redirectErrorStream(true);
                Process p = pb.start();
                try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(p.getInputStream()))) {
                    String line = r.readLine();
                    if (line != null) {
                        double val = Double.parseDouble(line.trim());
                        cachedSystemCpuPercent = Math.round(val * 100.0) / 100.0;
                    }
                }
            } else {
                // Linux system fallback: parse /proc/stat
                long[] first = readProcStat();
                Thread.sleep(100);
                long[] second = readProcStat();
                if (first != null && second != null) {
                    long idleDiff = second[1] - first[1];
                    long totalDiff = second[0] - first[0];
                    if (totalDiff > 0) {
                        double val = 100.0 * (totalDiff - idleDiff) / totalDiff;
                        cachedSystemCpuPercent = Math.round(val * 100.0) / 100.0;
                    }
                }
            }
        } catch (Exception e) {
            // Ignore
        }
    }

    private long[] readProcStat() {
        try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader("/proc/stat"))) {
            String line = r.readLine();
            if (line != null && line.startsWith("cpu")) {
                String[] parts = line.trim().split("\\s+");
                if (parts.length > 4) {
                    long user = Long.parseLong(parts[1]);
                    long nice = Long.parseLong(parts[2]);
                    long system = Long.parseLong(parts[3]);
                    long idle = Long.parseLong(parts[4]);
                    long iowait = parts.length > 5 ? Long.parseLong(parts[5]) : 0;
                    long irq = parts.length > 6 ? Long.parseLong(parts[6]) : 0;
                    long softirq = parts.length > 7 ? Long.parseLong(parts[7]) : 0;
                    long steal = parts.length > 8 ? Long.parseLong(parts[8]) : 0;

                    long idleTotal = idle + iowait;
                    long nonIdle = user + nice + system + irq + softirq + steal;
                    long total = idleTotal + nonIdle;
                    return new long[] { total, idleTotal };
                }
            }
        } catch (Exception e) {
            // Ignore
        }
        return null;
    }

    public ControlPlaneController(ServiceRegistry serviceRegistry, PolicyEngine policyEngine,
                                   PrometheusClient prometheusClient, BrainClient brainClient,
                                   HealingExecutor healingExecutor, GhostTrafficVerifier ghostTrafficVerifier,
                                   IncidentStore incidentStore) {
        this.serviceRegistry = serviceRegistry;
        this.policyEngine = policyEngine;
        this.prometheusClient = prometheusClient;
        this.brainClient = brainClient;
        this.healingExecutor = healingExecutor;
        this.ghostTrafficVerifier = ghostTrafficVerifier;
        this.incidentStore = incidentStore;
    }

    // 1. SERVICE REGISTRATION
    @PostMapping("/services/register")
    public ResponseEntity<?> registerService(@RequestBody ServiceRegistrationRequest dto) {
        // Enforce that the metricsUrl is actually being scraped by Prometheus
        if (dto.metricsUrl() == null || dto.metricsUrl().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                "status", "REJECTED",
                "reason", "metricsUrl is required. Service must expose a Prometheus-compatible /metrics endpoint."
            ));
        }
        if (!prometheusClient.isMetricsEndpointUp(dto.metricsUrl())) {
            System.out.println("[REGISTRY] Warning: metricsUrl " + dto.metricsUrl() + " is not yet visible in Prometheus. Registering anyway but metrics may be empty initially.");
        }
        serviceRegistry.registerService(dto);
        return ResponseEntity.ok(Map.of(
            "status", "REGISTERED",
            "serviceId", dto.serviceName()
        ));
    }

    @DeleteMapping("/services/{serviceId}")
    public ResponseEntity<?> deregisterService(@PathVariable String serviceId) {
        if (!serviceRegistry.getAllServices().containsKey(serviceId)) {
            return ResponseEntity.notFound().build();
        }
        serviceRegistry.deregisterService(serviceId);
        return ResponseEntity.ok(Map.of(
            "status", "DEREGISTERED",
            "serviceId", serviceId
        ));
    }

    @GetMapping("/services/precheck")
    public ResponseEntity<?> precheckMetricsUrl(@RequestParam String metricsUrl) {
        boolean up = prometheusClient.isMetricsEndpointUp(metricsUrl);
        return ResponseEntity.ok(Map.of("status", up ? "UP" : "DOWN"));
    }

    private String checkServiceHealth(String healthUrl) {
        if (healthUrl == null || healthUrl.isBlank()) {
            return "OFFLINE";
        }
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(healthUrl))
                    .GET()
                    .timeout(Duration.ofSeconds(1))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                String body = resp.body();
                if (body != null) {
                    String lower = body.toLowerCase();
                    if (lower.contains("\"status\"") && (lower.contains("\"up\"") || lower.contains("up"))) {
                        return "RUNNING";
                    }
                }
            }
        } catch (Exception e) {
            // Ignore / offline
        }
        return "OFFLINE";
    }

    // 2. SERVICE LIST — real metrics from Prometheus
    @GetMapping("/services")
    public ResponseEntity<List<ServiceListResponse>> getAllServices() {
        List<ServiceListResponse> response = new ArrayList<>();
        List<java.util.concurrent.CompletableFuture<ServiceListResponse>> futures = new ArrayList<>();

        for (Map.Entry<String, ServiceRegistry.PersistedService> entry : serviceRegistry.getAllServices().entrySet()) {
            ServiceRegistry.PersistedService svc = entry.getValue();

            futures.add(java.util.concurrent.CompletableFuture.supplyAsync(() -> {
                double cpu = prometheusClient.getCpuUsage(svc.getMetricsUrl());
                double mem = prometheusClient.getMemoryUsageMb(svc.getMetricsUrl());
                String status = checkServiceHealth(svc.getHealthUrl());

                return new ServiceListResponse(
                    svc.getServiceName(),
                    status,
                    cpu,
                    mem,
                    1,
                    "N/A",
                    svc.getHealthUrl(),
                    svc.getMetricsUrl()
                );
            }));
        }

        for (java.util.concurrent.CompletableFuture<ServiceListResponse> f : futures) {
            try {
                response.add(f.get(2, java.util.concurrent.TimeUnit.SECONDS));
            } catch (Exception e) {
                System.err.println("[CONTROL PLANE] Error fetching service state: " + e.getMessage());
            }
        }
        return ResponseEntity.ok(response);
    }

    // 3. SERVICE DETAIL
    @GetMapping("/services/{serviceId}")
    public ResponseEntity<?> getService(@PathVariable String serviceId) {
        ServiceRegistry.PersistedService svc = serviceRegistry.getAllServices().get(serviceId);
        if (svc == null) return ResponseEntity.notFound().build();

        double cpu = prometheusClient.getCpuUsage(svc.getMetricsUrl());
        double mem = prometheusClient.getMemoryUsageMb(svc.getMetricsUrl());
        String status = checkServiceHealth(svc.getHealthUrl());

        return ResponseEntity.ok(new ServiceListResponse(
            svc.getServiceName(),
            status,
            cpu,
            mem,
            1,
            "N/A",
            svc.getHealthUrl(),
            svc.getMetricsUrl()
        ));
    }

    // 4. INCIDENT LIST — real data from IncidentStore
    @GetMapping("/incidents")
    public ResponseEntity<List<IncidentResponse>> getIncidents(
            @RequestParam(required = false) String serviceId,
            @RequestParam(required = false) String status) {

        List<IncidentStore.StoredIncident> all = incidentStore.getAll();
        List<IncidentResponse> result = new ArrayList<>();
        for (IncidentStore.StoredIncident i : all) {
            if (serviceId != null && !serviceId.equals(i.serviceName())) continue;
            if (status    != null && !status.equalsIgnoreCase(i.status()))     continue;
            result.add(new IncidentResponse(
                i.incidentId(), i.serviceName(), i.decisionType(),
                i.status(), i.confidence(), i.timestamp()
            ));
        }
        return ResponseEntity.ok(result);
    }

    // 5. INCIDENT DETAIL — real data from IncidentStore
    @GetMapping("/incidents/{incidentId}")
    public ResponseEntity<IncidentDetailResponse> getIncidentDetail(@PathVariable String incidentId) {
        IncidentStore.StoredIncident i = incidentStore.getById(incidentId);
        if (i == null) return ResponseEntity.notFound().build();

        return ResponseEntity.ok(new IncidentDetailResponse(
            i.incidentId(),
            i.serviceName(),
            i.stackTrace(),
            i.logs(),
            new IncidentDetailResponse.MetricsSnapshot(i.cpuUsage(), i.memoryUsage(), i.requestRate()),
            new IncidentDetailResponse.AiDecision(i.decisionType(), i.reasoning(), i.confidence()),
            new IncidentDetailResponse.ExecutionResult("HEALED".equals(i.status()), i.status())
        ));
    }

    // 6. MANUAL HEAL TRIGGER — full pipeline: Prometheus → Brain → Executor → Verifier
    @PostMapping("/heal/manual")
    public ResponseEntity<Map<String, Object>> manualHeal(@RequestBody Map<String, String> request) {
        String serviceName = request.get("serviceName");
        if (serviceName == null || serviceName.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("status", "ERROR", "reason", "serviceName is required"));
        }

        ServiceRegistry.PersistedService svc = serviceRegistry.getAllServices().get(serviceName);
        if (svc == null) {
            return ResponseEntity.badRequest().body(Map.of("status", "ERROR", "reason", "Service not registered: " + serviceName));
        }

        // Mark as IN_PROGRESS immediately so frontend can show loading state
        String incidentId = "MANUAL-" + System.currentTimeMillis();
        healStatusMap.put(serviceName, Map.of(
            "incidentId", incidentId,
            "status", "IN_PROGRESS",
            "serviceName", serviceName
        ));

        // Run healing pipeline asynchronously so HTTP response returns immediately
        Thread.ofVirtual().start(() -> {
            try {
                System.out.println("[MANUAL HEAL] Starting pipeline for: " + serviceName);

                // ─── Step 1: Pull real Prometheus metrics ───────────────────────
                double cpuUsage    = prometheusClient.getCpuUsage(svc.getMetricsUrl());
                double memoryUsage = prometheusClient.getMemoryUsageMb(svc.getMetricsUrl());
                double requestRate = prometheusClient.getRequestRate(svc.getMetricsUrl());
                System.out.printf("[MANUAL HEAL] Metrics — CPU: %.2f%%, Mem: %.2fMB, RPS: %.2f%n",
                        cpuUsage, memoryUsage, requestRate);

                // ─── Step 2: Detect language from service name ──────────────────
                String language = svc.getServiceName().contains("node") ? "javascript" : "python";

                // ─── Step 3: Build incident payload ────────────────────────────
                IncidentPayload payload = new IncidentPayload(
                        incidentId,
                        serviceName,
                        language,
                        "ManualHealRequest",
                        "[Manual heal triggered via Control Panel]",
                        "[Manual heal triggered via Control Panel]",
                        Map.of("cpuUsage", cpuUsage, "memoryUsage", memoryUsage, "requestRate", requestRate),
                        "# Manual heal — no source code patch",
                        svc.getLogFilePath() != null ? svc.getLogFilePath() : "unknown"
                );

                // ─── Step 4: Ask Python Brain for decision ──────────────────────
                System.out.println("[MANUAL HEAL] Requesting AI decision from Python Brain...");
                HealingDecision decision = brainClient.sendIncidentPayload(payload);

                if (decision == null) {
                    System.err.println("[MANUAL HEAL] Brain returned no decision — defaulting to RESTART");
                    decision = new HealingDecision(incidentId, DecisionType.RESTART, 0.75, "Brain unavailable — defaulted to restart", null);
                }

                System.out.println("[MANUAL HEAL] Brain decision: " + decision.decisionType() + " (confidence: " + decision.confidence() + ")");

                // ─── Step 5: Execute healing ────────────────────────────────────
                healingExecutor.executeHealing(
                        serviceName,
                        payload.filePath(),
                        svc.getDockerComposePath(),
                        decision
                );

                // ─── Step 6: Ghost traffic verification ────────────────────────
                boolean healed = ghostTrafficVerifier.verifyService(serviceName);
                String finalStatus = healed ? "HEALED" : "FAILED";

                System.out.println("[MANUAL HEAL] Verification result: " + finalStatus);

                // ─── Update status map so polling endpoint returns result ───────
                healStatusMap.put(serviceName, Map.of(
                    "incidentId",   incidentId,
                    "status",       finalStatus,
                    "serviceName",  serviceName,
                    "decisionType", decision.decisionType().name(),
                    "confidence",   decision.confidence(),
                    "reasoning",    decision.reasoning() != null ? decision.reasoning() : "",
                    "cpuUsage",     cpuUsage,
                    "memoryUsage",  memoryUsage
                ));

                // ─── Persist to IncidentStore for GET /incidents ─────────────────
                final HealingDecision finalDecision = decision;
                incidentStore.add(new IncidentStore.StoredIncident(
                    incidentId, serviceName, "ManualHealRequest",
                    "[Manual heal triggered via Control Panel]",
                    "[Manual heal triggered via Control Panel]",
                    cpuUsage, memoryUsage, requestRate,
                    finalDecision.decisionType(), finalDecision.confidence(),
                    finalDecision.reasoning() != null ? finalDecision.reasoning() : "",
                    finalStatus, java.time.Instant.now().toString()
                ));

            } catch (Exception e) {
                System.err.println("[MANUAL HEAL - ERROR] " + e.getMessage());
                healStatusMap.put(serviceName, Map.of(
                    "incidentId",  incidentId,
                    "status",      "ERROR",
                    "serviceName", serviceName,
                    "reason",      e.getMessage() != null ? e.getMessage() : "Unknown error"
                ));
            }
        });

        return ResponseEntity.ok(Map.of(
            "status",     "IN_PROGRESS",
            "incidentId", incidentId,
            "serviceName", serviceName,
            "message",    "Healing pipeline started. Poll /heal/status/" + serviceName + " for result."
        ));
    }

    // 6b. HEAL STATUS POLL — frontend polls this after triggering manual heal
    @GetMapping("/heal/status/{serviceId}")
    public ResponseEntity<Map<String, Object>> getHealStatus(@PathVariable String serviceId) {
        Map<String, Object> status = healStatusMap.get(serviceId);
        if (status == null) {
            return ResponseEntity.ok(Map.of("status", "IDLE", "serviceName", serviceId));
        }
        return ResponseEntity.ok(status);
    }

    // 7. SYSTEM METRICS — queries host system CPU and RAM usage natively
    @GetMapping("/metrics/system")
    public ResponseEntity<SystemMetricsResponse> getSystemMetrics() {
        int total = serviceRegistry.getAllServices().size();

        double systemCpuPercent = cachedSystemCpuPercent;
        double systemMemMb = 0.0;

        try {
            com.sun.management.OperatingSystemMXBean osBean = 
                (com.sun.management.OperatingSystemMXBean) java.lang.management.ManagementFactory.getOperatingSystemMXBean();
            
            // Get total and free physical memory
            long totalMemory = osBean.getTotalMemorySize();
            long freeMemory = osBean.getFreeMemorySize();
            long usedMemoryBytes = totalMemory - freeMemory;
            
            double usedMemoryMb = (double) usedMemoryBytes / (1024.0 * 1024.0);
            systemMemMb = Math.round(usedMemoryMb * 100.0) / 100.0;
        } catch (Exception e) {
            System.err.println("[SYSTEM METRICS] Failed to fetch host system metrics natively: " + e.getMessage());
        }

        long healed  = incidentStore.countHealed();
        long active  = incidentStore.countActive();

        return ResponseEntity.ok(new SystemMetricsResponse(total, (int) active, (int) healed, 0, systemCpuPercent, systemMemMb));
    }

    @GetMapping("/metrics/service/{serviceId}")
    public ResponseEntity<ServiceMetricsResponse> getServiceMetrics(@PathVariable String serviceId) {
        ServiceRegistry.PersistedService svc = serviceRegistry.getAllServices().get(serviceId);
        long now = System.currentTimeMillis() / 1000;

        if (svc == null) {
            return ResponseEntity.notFound().build();
        }

        double cpu = prometheusClient.getCpuUsage(svc.getMetricsUrl());
        double mem = prometheusClient.getMemoryUsageMb(svc.getMetricsUrl());
        double rps = prometheusClient.getRequestRate(svc.getMetricsUrl());

        return ResponseEntity.ok(new ServiceMetricsResponse(
            List.of(new ServiceMetricsResponse.DataPoint(now, cpu)),
            List.of(new ServiceMetricsResponse.DataPoint(now, mem)),
            List.of(new ServiceMetricsResponse.DataPoint(now, rps))
        ));
    }

    // 7b. PROMETHEUS HTTP SD TARGETS
    @GetMapping("/prometheus/targets")
    public ResponseEntity<List<Map<String, Object>>> getPrometheusTargets() {
        List<Map<String, Object>> targetsList = new ArrayList<>();
        for (Map.Entry<String, ServiceRegistry.PersistedService> entry : serviceRegistry.getAllServices().entrySet()) {
            ServiceRegistry.PersistedService svc = entry.getValue();
            try {
                java.net.URI uri = java.net.URI.create(svc.getMetricsUrl());
                String host = uri.getHost();
                int port = uri.getPort();
                
                // Map localhost or 127.0.0.1 to host.docker.internal for Prometheus inside container
                String targetHost = host;
                if ("localhost".equalsIgnoreCase(host) || "127.0.0.1".equalsIgnoreCase(host)) {
                    targetHost = "host.docker.internal";
                }
                String target = targetHost + ":" + port;
                
                Map<String, Object> targetGroup = new java.util.HashMap<>();
                targetGroup.put("targets", List.of(target));
                targetGroup.put("labels", Map.of(
                    "job", "autosre-registered-services",
                    "service", svc.getServiceName()
                ));
                targetsList.add(targetGroup);
            } catch (Exception e) {
                System.err.println("[PROMETHEUS SD] Failed to parse metricsUrl: " + svc.getMetricsUrl());
            }
        }
        return ResponseEntity.ok(targetsList);
    }

    // 8. AI DECISION AUDIT — real data from IncidentStore
    @GetMapping("/ai/decisions")
    public ResponseEntity<List<AiDecisionAuditResponse>> getAiDecisions() {
        List<AiDecisionAuditResponse> result = new ArrayList<>();
        for (IncidentStore.StoredIncident i : incidentStore.getAll()) {
            result.add(new AiDecisionAuditResponse(
                i.incidentId(), i.decisionType(), i.confidence(), i.reasoning()
            ));
        }
        return ResponseEntity.ok(result);
    }

    // 9. EXECUTOR STATUS
    @GetMapping("/executor/status")
    public ResponseEntity<ExecutorStatusResponse> getExecutorStatus() {
        return ResponseEntity.ok(new ExecutorStatusResponse(
            policyEngine.getMode().name(),
            3, 5, false
        ));
    }

    @PostMapping("/executor/policy")
    public ResponseEntity<?> updateExecutorPolicy(@RequestBody Map<String, Object> body) {
        String modeStr = (String) body.get("mode");
        if (modeStr != null) {
            try {
                PolicyEngine.HealingMode mode = PolicyEngine.HealingMode.valueOf(modeStr);
                policyEngine.setMode(mode);
            } catch (Exception e) {
                return ResponseEntity.badRequest().body(Map.of("status", "FAILED", "reason", "Invalid mode value"));
            }
        }
        return ResponseEntity.ok(Map.of("status", "SUCCESS"));
    }
}
