package org.godn.localautosre.verifier;

import org.godn.localautosre.registry.ServiceRegistry;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/**
 * Validates the fix by sending synthetic HTTP traffic to the service's registered health endpoint.
 */
@Service
public class GhostTrafficVerifier {

    private final RestClient restClient;
    private final ServiceRegistry serviceRegistry;

    public GhostTrafficVerifier(ServiceRegistry serviceRegistry) {
        this.restClient = RestClient.create();
        this.serviceRegistry = serviceRegistry;
    }

    public boolean verifyService(String serviceId) {
        System.out.println("[VERIFIER] Firing ghost traffic to verify " + serviceId + " health...");

        ServiceRegistry.PersistedService svc = serviceRegistry.getAllServices().get(serviceId);
        String healthEndpoint = (svc != null && svc.getHealthUrl() != null && !svc.getHealthUrl().isBlank())
                ? svc.getHealthUrl()
                : "http://localhost:5000/health";

        System.out.println("[VERIFIER] Resolved Health URL: " + healthEndpoint);

        // Allow time for container to fully restart before hitting health check
        try {
            Thread.sleep(3000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        try {
            ResponseEntity<String> response = restClient.get()
                    .uri(healthEndpoint)
                    .retrieve()
                    .toEntity(String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                System.out.println("[VERIFIER - SUCCESS] Received 200 OK! Service " + serviceId + " is HEALED.");
                return true;
            } else {
                System.err.println("[VERIFIER - FAILED] Received " + response.getStatusCode() + ". Fix was ineffective.");
                return false;
            }
        } catch (Exception e) {
            System.err.println("[VERIFIER - FAILED] Could not connect to health endpoint: " + e.getMessage());
            return false;
        }
    }
}
