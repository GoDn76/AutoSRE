package org.godn.localautosre.client;

import org.godn.localautosre.model.HealingDecision;
import org.godn.localautosre.model.IncidentPayload;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Service
public class BrainClient {

    private static final Logger log = LoggerFactory.getLogger(BrainClient.class);

    @Value("${brain.url:http://localhost:8000}")
    private String brainUrl;

    private final HttpClient httpClient;
    private final ObjectMapper mapper;

    public BrainClient() {
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.mapper = new ObjectMapper();
    }

    public HealingDecision sendIncidentPayload(IncidentPayload payload) {
        String endpoint = brainUrl + "/ai/analyze";
        try {
            log.info("Sending incident payload to Brain: {}", endpoint);
            
            String jsonBody = mapper.writeValueAsString(payload);
            log.debug("Payload JSON length: {}", jsonBody.length());
            log.debug("Payload JSON: {}", jsonBody);
            
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .timeout(Duration.ofSeconds(60))
                    .build();
            
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            
            log.info("Brain Response Status: {}", response.statusCode());
            
            if (response.statusCode() == 200) {
                return mapper.readValue(response.body(), HealingDecision.class);
            } else {
                log.error("Failed to get decision from Brain: HTTP {} - {}", response.statusCode(), response.body());
                return null;
            }
        } catch (Exception e) {
            log.error("Failed to get decision from Brain: {}", e.getMessage(), e);
            return null;
        }
    }

    public void sendHealingFeedback(String incidentId, String decisionType, boolean success, double resolutionTimeSeconds) {
        sendHealingFeedback(incidentId, decisionType, success, resolutionTimeSeconds, java.util.Map.of());
    }

    public void sendHealingFeedback(String incidentId, String decisionType, boolean success, double resolutionTimeSeconds, java.util.Map<String, Object> metricsSnapshotAfter) {
        String endpoint = brainUrl + "/api/v1/memory/feedback";
        log.info("Sending healing feedback to Brain: {} - ID: {}, Decision: {}, Success: {}, Time: {}s, MetricsAfter: {}",
                endpoint, incidentId, decisionType, success, resolutionTimeSeconds, metricsSnapshotAfter);
        
        try {
            java.util.Map<String, Object> body = new java.util.HashMap<>();
            body.put("incident_id", incidentId);
            body.put("decision_type", decisionType);
            body.put("success", success);
            body.put("resolution_time_seconds", resolutionTimeSeconds);
            body.put("metrics_snapshot_after", metricsSnapshotAfter);
            body.put("timestamp", java.time.Instant.now().toString());
            
            String jsonBody = mapper.writeValueAsString(body);
            log.debug("Feedback JSON: {}", jsonBody);
            
            // Execute as asynchronous non-blocking REST call with exponential retries and backoff
            Thread.ofVirtual().start(() -> {
                int maxRetries = 3;
                int attempt = 0;
                long delayMs = 1000; // start with 1s delay
                boolean sent = false;

                while (attempt < maxRetries && !sent) {
                    attempt++;
                    try {
                        HttpRequest request = HttpRequest.newBuilder()
                                .uri(URI.create(endpoint))
                                .header("Content-Type", "application/json")
                                .header("Accept", "application/json")
                                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                                .timeout(Duration.ofSeconds(10))
                                .build();
                        
                        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                        if (response.statusCode() == 200 || response.statusCode() == 201) {
                            log.info("Successfully sent healing feedback to Brain on attempt {}. Status: {}", attempt, response.statusCode());
                            sent = true;
                        } else {
                            log.warn("Failed to send healing feedback to Brain on attempt {}/{} (Status: {}). Body: {}",
                                    attempt, maxRetries, response.statusCode(), response.body());
                            if (attempt < maxRetries) {
                                Thread.sleep(delayMs);
                                delayMs *= 2; // exponential backoff
                            }
                        }
                    } catch (Exception e) {
                        log.error("Error sending healing feedback on attempt {}/{} to Brain: {}", attempt, maxRetries, e.getMessage());
                        if (attempt < maxRetries) {
                            try {
                                Thread.sleep(delayMs);
                                delayMs *= 2;
                            } catch (InterruptedException ie) {
                                Thread.currentThread().interrupt();
                                break;
                            }
                        }
                    }
                }

                if (!sent) {
                    log.error("Failed to send healing feedback to Brain after {} attempts. Graceful fallback executed.", maxRetries);
                }
            });
        } catch (Exception e) {
            log.error("Failed to serialize feedback payload: {}", e.getMessage(), e);
        }
    }
}
