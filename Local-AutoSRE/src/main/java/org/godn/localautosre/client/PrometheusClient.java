package org.godn.localautosre.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

/**
 * Queries the Prometheus HTTP API for real-time service metrics.
 * All queries are scoped per instance using the "instance" label derived
 * from the registered metricsUrl (host:port) to avoid cross-service bleed.
 */
@Service
public class PrometheusClient {

    @Value("${prometheus.url:http://localhost:9090}")
    private String prometheusUrl;

    private final HttpClient http;
    private final ObjectMapper mapper;

    public PrometheusClient() {
        this.http = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(3))
                .build();
        this.mapper = new ObjectMapper();
    }

    private String getPrometheusBase() {
        String base = prometheusUrl != null ? prometheusUrl.trim() : "http://localhost:9090";
        if (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }
        return base + "/api/v1/query";
    }

    /**
     * Extracts the "host:port" instance label from a full metricsUrl.
     * e.g. "http://localhost:8001/metrics" -> "host.docker.internal:8001"
     *
     * Prometheus stores the target as the hostname:port it was configured to scrape.
     * Since Prometheus runs in Docker and scrapes using host.docker.internal,
     * we must convert localhost/127.0.0.1 to host.docker.internal for label matching.
     */
    private String portToInstance(String metricsUrl) {
        try {
            URI uri = URI.create(metricsUrl);
            String host = uri.getHost();
            int port = uri.getPort();
            if ("localhost".equalsIgnoreCase(host) || "127.0.0.1".equalsIgnoreCase(host)) {
                return "host.docker.internal:" + port;
            }
            return host + ":" + port;
        } catch (Exception e) {
            return metricsUrl;
        }
    }

    /**
     * Queries a PromQL expression, returns the first numeric result value.
     * Returns -1 if no data or Prometheus unreachable.
     */
    private double query(String promql) {
        try {
            String encoded = URLEncoder.encode(promql, StandardCharsets.UTF_8);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(getPrometheusBase() + "?query=" + encoded))
                    .GET()
                    .timeout(Duration.ofSeconds(3))
                    .build();
            HttpResponse<String> resp = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) return -1;

            JsonNode root = mapper.readTree(resp.body());
            JsonNode results = root.path("data").path("result");
            if (results.isEmpty()) return -1;

            // Return first matching result's value
            String val = results.get(0).path("value").get(1).asText("-1");
            return Double.parseDouble(val);
        } catch (Exception e) {
            System.err.println("[PROMETHEUS] Query failed for '" + promql + "': " + e.getMessage());
            return -1;
        }
    }

    /**
     * Real-time CPU usage % for the service identified by its metricsUrl.
     * Uses 1-minute rate of process_cpu_seconds_total, filtered by instance label.
     */
    public double getCpuUsage(String metricsUrl) {
        String instance = portToInstance(metricsUrl);
        // Try 30s window first (works right after Prometheus starts)
        String promql = "rate(process_cpu_seconds_total{instance=\"" + instance + "\"}[30s]) * 100";
        double val = query(promql);
        if (val <= 0) {
            // Fall back to 1m window for more stable reading
            promql = "rate(process_cpu_seconds_total{instance=\"" + instance + "\"}[1m]) * 100";
            val = query(promql);
        }
        return val < 0 ? 0.0 : Math.round(val * 100.0) / 100.0;
    }

    /**
     * Real-time resident memory usage in MB for the service.
     * process_resident_memory_bytes / 1024 / 1024
     */
    public double getMemoryUsageMb(String metricsUrl) {
        String instance = portToInstance(metricsUrl);
        // Instant query — works immediately without needing rate history
        String promql = "process_resident_memory_bytes{instance=\"" + instance + "\"} / 1024 / 1024";
        double val = query(promql);
        if (val <= 0) {
            // Fallback: python_info or similar to check if target is alive at all
            promql = "process_virtual_memory_bytes{instance=\"" + instance + "\"} / 1024 / 1024";
            val = query(promql);
        }
        return val < 0 ? 0.0 : Math.round(val * 100.0) / 100.0;
    }

    /**
     * HTTP request rate (req/sec over 1m window) using http_requests_total.
     * Falls back to 0 if metric is not exposed by the service.
     */
    public double getRequestRate(String metricsUrl) {
        String instance = portToInstance(metricsUrl);
        // Node's prom-client uses http_request_duration_ms_count, Python uses custom counter
        // Try the most common label used by prometheus_client / prom-client
        String promql = "rate(http_requests_total{instance=\"" + instance + "\"}[1m])";
        double val = query(promql);
        if (val < 0) {
            // Fallback: prom-client Node.js metric name
            promql = "rate(http_request_duration_ms_count{instance=\"" + instance + "\"}[1m])";
            val = query(promql);
        }
        return val < 0 ? 0.0 : Math.round(val * 100.0) / 100.0;
    }

    /**
     * Validates that a metricsUrl is actually scraping successfully in Prometheus.
     * Returns true only if the target is "up" (health=up in Prometheus targets).
     */
    public boolean isMetricsEndpointUp(String metricsUrl) {
        String instance = portToInstance(metricsUrl);
        // up{instance="..."} returns 1 if Prometheus can scrape it, 0 otherwise
        String promql = "up{instance=\"" + instance + "\"}";
        double val = query(promql);
        return val == 1.0;
    }

    /**
     * Queries ALL active Prometheus scrape targets using the up{} metric.
     * Returns a map of instance label -> CPU usage %.
     * This is independent of the service registry — any service Prometheus scrapes
     * will appear here, whether registered with AutoSRE or not.
     */
    public Map<String, Double> getAllTargetMetrics() {
        Map<String, Double> result = new java.util.LinkedHashMap<>();
        try {
            // Query all up{} targets to discover active instances
            String encoded = URLEncoder.encode("up", StandardCharsets.UTF_8);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(getPrometheusBase() + "?query=" + encoded))
                    .GET().timeout(Duration.ofSeconds(3)).build();
            HttpResponse<String> resp = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) return result;

            JsonNode root = mapper.readTree(resp.body());
            JsonNode results = root.path("data").path("result");
            for (JsonNode r : results) {
                String instance = r.path("metric").path("instance").asText();
                // For each discovered instance, get CPU usage
                String cpuPromql = "rate(process_cpu_seconds_total{instance=\"" + instance + "\"}[1m]) * 100";
                double cpu = query(cpuPromql);
                result.put(instance, cpu < 0 ? 0.0 : Math.round(cpu * 100.0) / 100.0);
            }
        } catch (Exception e) {
            System.err.println("[PROMETHEUS] getAllTargetMetrics failed: " + e.getMessage());
        }
        return result;
    }
}
