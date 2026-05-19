package org.godn.localautosre.client;

import org.godn.localautosre.model.HealingDecision;
import org.godn.localautosre.model.IncidentPayload;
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
            System.out.println("Sending incident payload to Brain: " + endpoint);
            
            String jsonBody = mapper.writeValueAsString(payload);
            System.out.println("Payload JSON length: " + jsonBody.length());
            System.out.println("Payload JSON: " + jsonBody);
            
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .timeout(Duration.ofSeconds(60))
                    .build();
            
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            
            System.out.println("Brain Response Status: " + response.statusCode());
            
            if (response.statusCode() == 200) {
                return mapper.readValue(response.body(), HealingDecision.class);
            } else {
                System.err.println("Failed to get decision from Brain: HTTP " + response.statusCode() + " - " + response.body());
                return null;
            }
        } catch (Exception e) {
            System.err.println("Failed to get decision from Brain: " + e.getMessage());
            return null;
        }
    }
}
