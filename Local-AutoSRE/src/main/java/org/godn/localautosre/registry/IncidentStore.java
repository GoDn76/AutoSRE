package org.godn.localautosre.registry;

import org.godn.localautosre.model.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * In-memory store for all incidents detected and healed by the platform.
 * Populated by CrashWatcher (auto) and ControlPlaneController (manual heal).
 * Serves GET /incidents and GET /ai/decisions endpoints.
 */
@Service
public class IncidentStore {

    public record StoredIncident(
        String incidentId,
        String serviceName,
        String errorType,
        String stackTrace,
        String logs,
        double cpuUsage,
        double memoryUsage,
        double requestRate,
        DecisionType decisionType,
        double confidence,
        String reasoning,
        String status,      // HEALED | FAILED | IN_PROGRESS
        String timestamp
    ) {}

    // CopyOnWriteArrayList is safe for concurrent reads + occasional writes
    private final List<StoredIncident> incidents = new CopyOnWriteArrayList<>();

    public void add(StoredIncident incident) {
        // Insert newest first
        incidents.add(0, incident);
        // Cap at 200 to avoid unbounded growth
        if (incidents.size() > 200) {
            incidents.remove(incidents.size() - 1);
        }
        System.out.println("[INCIDENT STORE] Saved incident " + incident.incidentId()
                + " for " + incident.serviceName() + " — " + incident.status());
    }

    public List<StoredIncident> getAll() {
        return new ArrayList<>(incidents);
    }

    public StoredIncident getById(String incidentId) {
        return incidents.stream()
                .filter(i -> i.incidentId().equals(incidentId))
                .findFirst()
                .orElse(null);
    }

    public long countHealed() {
        return incidents.stream().filter(i -> "HEALED".equals(i.status())).count();
    }

    public long countActive() {
        return incidents.stream().filter(i -> "IN_PROGRESS".equals(i.status())).count();
    }
}
